import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import {
  buildLendWithdrawCollateral,
  buildLendWithdrawCollateralStEth,
  findLendCallRevertMessage,
  publicLendMarketQuery,
  useSendLendPlan,
  walletLendPositionQueryOptions,
  type LendMarketReadArgs,
  type SendLendPlanArgs,
} from 'modules/lend';
import { readFreshPublicQuery } from 'modules/query';
import { TxWouldRevertError, useDappStatus } from 'modules/web3';
import { TxAmount } from 'shared/transaction-stage-modal';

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

      // The call through the bundler cannot be run before the account
      // lets the adapter act for it. The same withdrawal straight from the
      // core can: it fails for the same reasons.
      const checkDirectWithdrawal = async () => {
        invariant(collateralToSend, 'the plan is built first');
        const revertMessage = await findLendCallRevertMessage({
          publicClient,
          account: address,
          call: buildDirectPlan(collateralToSend).call,
          tokenSymbol: token,
        });
        if (revertMessage) throw new TxWouldRevertError(revertMessage);
      };

      const amountLine = (
        <TxAmount
          symbol={token}
          amount={amount}
          decimals={market.collateralDecimals}
        />
      );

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
        success: {
          title: 'Withdraw collateral submitted',
          subTitle: amountLine,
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
