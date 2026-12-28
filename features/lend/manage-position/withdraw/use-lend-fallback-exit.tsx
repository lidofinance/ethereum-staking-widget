import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import invariant from 'tiny-invariant';
import { Stack } from '@lidofinance/lido-app-ui';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  buildLendFallbackExit,
  getLendRevertMessage,
  padLendSettlementGasEstimate,
  publicLendMarketQuery,
  readLendFallbackExitAmounts,
  useSendLendPlan,
  walletLendFallbackExitQueryOptions,
  walletLendPositionQueryOptions,
  walletLendWalletQueryOptions,
  type LendCheckPhase,
  type LendFallbackExit,
  type LendFallbackExitRequest,
  type LendMarketReadArgs,
  type SendLendPlanArgs,
} from 'modules/lend';
import { readFreshPublicQuery } from 'modules/query';
import { TxWouldRevertError, useDappStatus } from 'modules/web3';
import { TxAmount } from 'shared/transaction-stage-modal';

import { CHECK_UNAVAILABLE } from '../../utils/direct-call-check';
import { getLendLoanTokens } from '../loan-tokens';
import {
  checkFallbackExitAtSend,
  getFallbackExitMarketRefusal,
  getFallbackExitMinimums,
} from './fallback-exit';
import { getLendWithdrawRoute } from './withdraw-limit';

import type { LendWithdrawFormValidatedValues } from './types';

type UseLendFallbackExitArgs = {
  // undefined without a deployment on the chain
  readArgs: LendMarketReadArgs | undefined;
  /** the collateral token of the market, as the page names it */
  collateralSymbol: string;
  analytics?: SendLendPlanArgs['analytics'];
  onRetry?: () => void;
};

export type LendFallbackExitArgs = LendWithdrawFormValidatedValues & {
  request: LendFallbackExitRequest;
  /** the exit the form showed for the amount */
  shownExit: LendFallbackExit;
};

/**
 * Withdraws a deposit over the liquidity of the market: the free part in the
 * loan token, the rest in collateral. The exit is read again before the
 * first step and before the call, and the call carries the least it may give.
 */
export const useLendFallbackExit = ({
  readArgs,
  collateralSymbol,
  analytics,
  onRetry,
}: UseLendFallbackExitArgs) => {
  const sendLendPlan = useSendLendPlan();
  const queryClient = useQueryClient();
  const { address } = useDappStatus();

  return useCallback(
    async ({ amount, token, request, shownExit }: LendFallbackExitArgs) => {
      invariant(readArgs && address, 'needs a market and a connected wallet');
      const { deployment, market } = readArgs;
      const { bundler } = deployment;
      invariant(bundler, 'a fallback exit goes through the bundler');
      invariant(
        getLendLoanTokens(market, bundler).includes(token),
        'the market has no such loan token',
      );

      // The liquidity moves while the form is open. An amount the vault can
      // cover by itself is not sent over the liquidity.
      const assertMarketTakesExit = async () => {
        const marketNow = await readFreshPublicQuery(
          queryClient,
          publicLendMarketQuery(readArgs),
        );
        const [positionNow, walletNow] = await Promise.all([
          queryClient.query({
            ...walletLendPositionQueryOptions(readArgs, address),
            staleTime: 0,
          }),
          queryClient.query({
            ...walletLendWalletQueryOptions(readArgs, address),
            staleTime: 0,
          }),
        ]);
        const refusal = getFallbackExitMarketRefusal({
          isPaused: marketNow.isPaused,
          hasBadDebt: marketNow.hasBadDebt,
          routeNow: getLendWithdrawRoute({
            amount,
            supplyAssets: positionNow.supplyAssets,
            supplyShares: positionNow.supplyShares,
            maxWithdraw: walletNow.maxWithdraw,
            maxRedeem: walletNow.maxRedeem,
            hasFallbackExit: true,
          }),
          badDebtMessage: getLendRevertMessage('SettlementBadDebt'),
        });
        if (refusal) throw new TxWouldRevertError(refusal);
      };

      // Read under the key of the form, so the form shows the new figures.
      // The exit must still be the one the user saw, in each of its parts.
      const readExitToSend = async () => {
        const answerNow = await queryClient
          .query({
            ...walletLendFallbackExitQueryOptions(readArgs, address, request),
            staleTime: 0,
            retry: false,
          })
          .catch(() => {
            // a step is not sent for an exit that was not checked
            throw new TxWouldRevertError(CHECK_UNAVAILABLE);
          });
        const { exit, refusal } = checkFallbackExitAtSend({
          request,
          shownExit,
          answerNow,
        });
        if (refusal !== undefined) throw new TxWouldRevertError(refusal);
        return exit;
      };

      const buildPlan = async () => {
        await assertMarketTakesExit();
        const exitNow = await readExitToSend();
        return buildLendFallbackExit({
          market,
          bundler,
          account: address,
          shares: exitNow.shares,
          // held to what the user saw, not to the later read
          ...getFallbackExitMinimums(shownExit),
          isNative: token === TOKEN_SYMBOLS.eth,
        });
      };

      // The minimums of the call hold the value of both parts together. The
      // split between the tokens can move while the approval is confirmed.
      const checkExitBeforeCall = async (phase: LendCheckPhase) => {
        if (phase === 'beforeCall') await readExitToSend();
      };

      const renderAmounts = (loanAssets: bigint, collateral: bigint) => (
        <Stack gap={8} align="center">
          {loanAssets > 0n && (
            <span>
              <TxAmount
                symbol={token}
                amount={loanAssets}
                decimals={market.loanDecimals}
              />
            </span>
          )}
          {collateral > 0n && (
            <span>
              <TxAmount
                symbol={collateralSymbol}
                amount={collateral}
                decimals={market.collateralDecimals}
              />
            </span>
          )}
        </Stack>
      );
      // both parts as the form showed them: the block sets the final split
      const amountLine = renderAmounts(
        shownExit.loanAssets,
        shownExit.collateralSeized,
      );

      const { isSuccess } = await sendLendPlan({
        kind: 'lend-fallback-exit',
        chainId: deployment.chainId,
        account: address,
        plan: buildPlan,
        action: 'Withdraw',
        amountLine,
        submitTitles: {
          sign: 'Confirm withdrawal',
          pending: 'Withdrawal in progress',
        },
        // the approval is of the share token of the vault, not of an amount
        getApprovalLine: () => null,
        // the split the vault logged in the block
        success: (logs) => {
          const exit =
            logs &&
            readLendFallbackExitAmounts({
              logs,
              vault: market.vault,
              owner: address,
            });
          return {
            title: 'Withdraw submitted',
            subTitle:
              exit && (exit.assetsWithdrawn > 0n || exit.collateralSeized > 0n)
                ? renderAmounts(exit.assetsWithdrawn, exit.collateralSeized)
                : amountLine,
          };
        },
        tokenSymbol: token,
        analytics,
        padCallGasEstimate: padLendSettlementGasEstimate,
        checkBeforeSubmit: checkExitBeforeCall,
        onRetry,
      });
      return isSuccess;
    },
    [
      readArgs,
      collateralSymbol,
      address,
      sendLendPlan,
      queryClient,
      analytics,
      onRetry,
    ],
  );
};
