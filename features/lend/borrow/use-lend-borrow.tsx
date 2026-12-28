import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  buildLendBorrow,
  buildLendBorrowNative,
  publicLendMarketQuery,
  useSendLendPlan,
  walletLendPositionQueryOptions,
  type LendCheckPhase,
  type LendMarketReadArgs,
  type SendLendPlanArgs,
} from 'modules/lend';
import { readFreshPublicQuery } from 'modules/query';
import { TxWouldRevertError, useDappStatus } from 'modules/web3';
import { TxAmount } from 'shared/transaction-stage-modal';

import { assertDirectCallPasses } from '../utils/direct-call-check';
import { checkBorrowAtSend } from './borrow-rules';
import { getLendBorrowTokens } from './borrow-tokens';

import type { LendBorrowFormValidatedValues } from './types';

type UseLendBorrowArgs = {
  // undefined without a deployment on the chain
  readArgs: LendMarketReadArgs | undefined;
  analytics?: SendLendPlanArgs['analytics'];
  onRetry?: () => void;
};

/** borrows the loan token of the market against the collateral of the account */
export const useLendBorrow = ({
  readArgs,
  analytics,
  onRetry,
}: UseLendBorrowArgs) => {
  const sendLendPlan = useSendLendPlan();
  const queryClient = useQueryClient();
  const { address } = useDappStatus();

  return useCallback(
    async ({ amount, token }: LendBorrowFormValidatedValues) => {
      invariant(readArgs && address, 'needs a market and a connected wallet');
      const { publicClient, deployment, market } = readArgs;
      const { core, bundler } = deployment;
      invariant(
        getLendBorrowTokens(market, bundler).includes(token),
        'the market has no such token',
      );
      const isNative = token === TOKEN_SYMBOLS.eth;

      // The form holds the limit of its last poll, and the debt grows with
      // every block. The position is read at the block of a new snapshot.
      const readBorrowToSend = async () => {
        const marketNow = await readFreshPublicQuery(
          queryClient,
          publicLendMarketQuery(readArgs),
        );
        const positionNow = await queryClient.query({
          ...walletLendPositionQueryOptions(readArgs, address),
          staleTime: 0,
        });
        const { assets, refusal } = checkBorrowAtSend({
          amount,
          room: positionNow.borrowRoom,
          liquidity: marketNow.availableLiquidity,
          isBanned: positionNow.banned === true,
          isPaused: marketNow.isPaused,
          isFrozen: marketNow.isFrozen,
        });
        if (refusal !== undefined) throw new TxWouldRevertError(refusal);
        return assets;
      };

      const buildDirectPlan = (assets: bigint) =>
        buildLendBorrow({ core, market, account: address, assets });

      // set by the build of the plan, which runs first
      let borrowToSend: bigint | undefined;
      const buildPlan = async () => {
        const assets = await readBorrowToSend();
        borrowToSend = assets;
        if (!isNative) return buildDirectPlan(assets);
        invariant(bundler, 'native ETH needs the bundler');
        return buildLendBorrowNative({
          core,
          market,
          bundler,
          account: address,
          assets,
        });
      };

      // The bundle cannot be run before the account lets the adapter act for
      // it. The same loan straight from the core fails for the same reasons.
      const checkDirectBorrow = async (phase: LendCheckPhase) => {
        invariant(borrowToSend, 'the plan is built first');
        await assertDirectCallPasses({
          publicClient,
          account: address,
          call: buildDirectPlan(borrowToSend).call,
          tokenSymbol: token,
          phase,
        });
      };

      const amountLine = (
        <TxAmount
          symbol={token}
          amount={amount}
          decimals={market.loanDecimals}
        />
      );

      const { isSuccess } = await sendLendPlan({
        kind: 'lend-borrow',
        chainId: deployment.chainId,
        account: address,
        plan: buildPlan,
        action: 'Borrow',
        amountLine,
        submitTitles: {
          sign: 'Confirm borrow',
          pending: 'Borrow in progress',
        },
        // a loan needs no token approval
        getApprovalLine: () => null,
        success: { title: 'Borrow submitted', subTitle: amountLine },
        tokenSymbol: token,
        analytics,
        checkBeforeSubmit: isNative ? checkDirectBorrow : undefined,
        onRetry,
      });
      return isSuccess;
    },
    [readArgs, address, sendLendPlan, queryClient, analytics, onRetry],
  );
};
