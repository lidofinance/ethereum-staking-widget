import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import {
  buildLendWithdrawCollateral,
  buildLendWithdrawCollateralStEth,
  publicLendMarketQuery,
  readLendTokenReceived,
  useSendLendPlan,
  walletLendPositionQueryOptions,
  type LendCheckPhase,
  type LendMarketReadArgs,
  type SendLendPlanArgs,
} from 'modules/lend';
import { readFreshPublicQuery } from 'modules/query';
import { TxWouldRevertError, useDappStatus } from 'modules/web3';
import { TxAmount } from 'shared/transaction-stage-modal';

import { assertDirectCallPasses } from '../../utils/direct-call-check';
import {
  isStEthCollateralToken,
  listLendCollateralTokens,
  type LendCollateralTokens,
} from '../collateral-tokens';
import { LIMIT_CHANGED, getCollateralToSend } from './withdraw-rules';

import type { LendWithdrawCollateralFormValidatedValues } from './types';

type UseLendWithdrawCollateralArgs = {
  // undefined without a deployment on the chain
  readArgs: LendMarketReadArgs | undefined;
  tokens: LendCollateralTokens | undefined;
  analytics?: SendLendPlanArgs['analytics'];
  onRetry?: () => void;
};

export type LendWithdrawCollateralArgs =
  LendWithdrawCollateralFormValidatedValues & {
    /** the collateral the form showed for the amount */
    shownCollateral: bigint;
  };

/** withdraws collateral from the position of the account */
export const useLendWithdrawCollateral = ({
  readArgs,
  tokens,
  analytics,
  onRetry,
}: UseLendWithdrawCollateralArgs) => {
  const sendLendPlan = useSendLendPlan();
  const queryClient = useQueryClient();
  const { address } = useDappStatus();

  return useCallback(
    async ({ amount, token, shownCollateral }: LendWithdrawCollateralArgs) => {
      invariant(
        readArgs && tokens && address,
        'needs a market and a connected wallet',
      );
      const { publicClient, deployment, market } = readArgs;
      const { core, bundler } = deployment;
      invariant(
        listLendCollateralTokens(tokens).includes(token),
        'the market has no such token',
      );
      const isStEth = isStEthCollateralToken(token, tokens);

      // The form holds the limit of its last poll, and the debt grows with
      // every block. The position is read at the block of a new snapshot.
      const readCollateralToSend = async () => {
        await readFreshPublicQuery(
          queryClient,
          publicLendMarketQuery(readArgs),
        );
        const { withdrawLimit, canWithdrawCollateral } =
          await queryClient.query({
            ...walletLendPositionQueryOptions(readArgs, address),
            staleTime: 0,
          });
        if (!withdrawLimit || !canWithdrawCollateral)
          throw new TxWouldRevertError(LIMIT_CHANGED);
        const { collateral, refusal } = getCollateralToSend({
          shownCollateral,
          isStEth,
          limit: withdrawLimit,
        });
        if (refusal !== undefined) throw new TxWouldRevertError(refusal);
        return collateral;
      };

      const buildDirectPlan = (assets: bigint) =>
        buildLendWithdrawCollateral({ core, market, account: address, assets });

      // set by the build of the plan, which runs first
      let collateralToSend: bigint | undefined;
      const buildPlan = async () => {
        const assets = await readCollateralToSend();
        collateralToSend = assets;
        if (!isStEth) return buildDirectPlan(assets);
        invariant(bundler, 'stETH needs the bundler');
        return buildLendWithdrawCollateralStEth({
          core,
          market,
          bundler,
          account: address,
          wstEthAmount: assets,
        });
      };

      // The bundle cannot be run before the account lets the adapter act for
      // it. The same withdrawal from the core fails for the same reasons.
      const checkDirectWithdrawal = async (phase: LendCheckPhase) => {
        invariant(collateralToSend, 'the plan is built first');
        await assertDirectCallPasses({
          publicClient,
          account: address,
          call: buildDirectPlan(collateralToSend).call,
          tokenSymbol: token,
          phase,
        });
      };

      const renderAmount = (assets: bigint) => (
        <TxAmount
          symbol={token}
          amount={assets}
          decimals={market.collateralDecimals}
        />
      );
      const amountLine = renderAmount(amount);

      const { isSuccess } = await sendLendPlan({
        kind: 'lend-withdraw-collateral',
        chainId: deployment.chainId,
        account: address,
        plan: buildPlan,
        action: 'Withdraw collateral',
        amountLine,
        submitTitles: {
          sign: 'Confirm collateral withdrawal',
          pending: 'Collateral withdrawal in progress',
        },
        // a withdrawal needs no token approval
        getApprovalLine: () => null,
        // stETH arrives a few wei under the amount: the transfer says how much
        success: (logs) => {
          const stEthReceived =
            logs && isStEth && bundler
              ? readLendTokenReceived({
                  logs,
                  token: bundler.stEth,
                  sender: bundler.generalAdapter,
                  receiver: address,
                })
              : undefined;
          // without stETH the collateral that left is the amount that was sent
          const collateralSent = isStEth ? undefined : collateralToSend;
          return {
            title: 'Withdraw collateral submitted',
            subTitle: renderAmount(stEthReceived || collateralSent || amount),
          };
        },
        tokenSymbol: token,
        analytics,
        checkBeforeSubmit: isStEth ? checkDirectWithdrawal : undefined,
        onRetry,
      });
      return isSuccess;
    },
    [readArgs, tokens, address, sendLendPlan, queryClient, analytics, onRetry],
  );
};
