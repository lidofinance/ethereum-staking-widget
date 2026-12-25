import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import invariant from 'tiny-invariant';
import { Stack } from '@lidofinance/lido-app-ui';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  buildLendRepayWithdrawBundle,
  buildLendWithdrawCollateral,
  getCollateralWithdrawLimit,
  listLendCallers,
  publicLendMarketQuery,
  readLendRepaidAssets,
  readLendTokenReceived,
  useSendLendPlan,
  walletLendPositionQueryOptions,
  walletLendWalletQueryOptions,
  type LendCall,
  type LendCheckPhase,
  type LendMarketReadArgs,
  type SendLendPlanArgs,
} from 'modules/lend';
import { readFreshPublicQuery } from 'modules/query';
import { TxWouldRevertError, useDappStatus } from 'modules/web3';
import { TxAmount } from 'shared/transaction-stage-modal';

import { getLendBorrowTokens } from '../borrow/borrow-tokens';
import {
  isStEthCollateralToken,
  listLendCollateralTokens,
  type LendCollateralTokens,
} from '../manage-collateral/collateral-tokens';
import { getCollateralToSend } from '../manage-collateral/withdraw/withdraw-rules';
import { assertDirectCallPasses } from '../utils/direct-call-check';
import { checkCollateralAtSend, getDebtLeftAtCall } from './repay-collateral';
import { checkRepayAtSend } from './repay-rules';

import type { LendLoanToken } from '../manage-position/loan-tokens';

type UseLendRepayWithdrawArgs = {
  // undefined without a deployment on the chain
  readArgs: LendMarketReadArgs | undefined;
  /** undefined where the form has no collateral field */
  collateralTokens: LendCollateralTokens | undefined;
  analytics?: SendLendPlanArgs['analytics'];
  onRetry?: () => void;
};

type LendRepayWithdrawArgs = {
  amount: bigint;
  token: LendLoanToken;
  /** the debt the user chose to repay whole; none for a part of the debt */
  chosenWholeDebt: bigint | undefined;
  /** the ETH kept for the gas of a repay in native ETH; undefined when unpriced */
  gasReserve: bigint | undefined;
  /** the collateral amount as the form shows it, in its token */
  collateralAmount: bigint;
  collateralToken: string;
  /** the collateral the form showed for that amount */
  shownCollateral: bigint;
};

/** what the built plan sends, for the checks that run after the build */
type SentRepayWithdraw = {
  collateral: bigint;
  isWholeDebt: boolean;
  /** calls that fail for the same reasons as a part of the bundle */
  standIns: { call: LendCall; tokenSymbol: string }[];
};

/** repays the loan and withdraws collateral in one transaction */
export const useLendRepayWithdraw = ({
  readArgs,
  collateralTokens,
  analytics,
  onRetry,
}: UseLendRepayWithdrawArgs) => {
  const sendLendPlan = useSendLendPlan();
  const queryClient = useQueryClient();
  const { address } = useDappStatus();

  return useCallback(
    async ({
      amount,
      token,
      chosenWholeDebt,
      gasReserve,
      collateralAmount,
      collateralToken,
      shownCollateral,
    }: LendRepayWithdrawArgs) => {
      invariant(
        readArgs && collateralTokens && address,
        'needs a market and a connected wallet',
      );
      const { publicClient, deployment, market } = readArgs;
      const { core, bundler } = deployment;
      invariant(bundler?.coreActions, 'needs the bundler of this core');
      invariant(
        getLendBorrowTokens(market, bundler).includes(token) &&
          listLendCollateralTokens(collateralTokens).includes(collateralToken),
        'the market has no such token',
      );
      const isNative = token === TOKEN_SYMBOLS.eth;
      const isStEth = isStEthCollateralToken(collateralToken, collateralTokens);

      // the market first: the position is read at the block of its snapshot
      const readPositionNow = async () => {
        const marketNow = await readFreshPublicQuery(
          queryClient,
          publicLendMarketQuery(readArgs),
        );
        const positionNow = await queryClient.query({
          ...walletLendPositionQueryOptions(readArgs, address),
          staleTime: 0,
        });
        return { marketNow, positionNow };
      };
      type PositionNow = Awaited<ReturnType<typeof readPositionNow>>;

      // the collateral is judged against the debt the repay leaves
      const checkCollateralNow = (
        { marketNow, positionNow }: PositionNow,
        collateral: bigint,
        debtAfter: bigint,
      ) =>
        checkCollateralAtSend({
          shownCollateral: collateral,
          isStEth,
          debtAfter,
          limit: getCollateralWithdrawLimit(marketNow, {
            collateral: positionNow.collateral,
            buckets: positionNow.buckets,
            debt: debtAfter,
          }),
          isFrozen: marketNow.isFrozen,
        });

      // set by the build of the plan, which runs first
      let sent: SentRepayWithdraw | undefined;

      // The form holds the position of its last poll. Both parts are sized
      // by the position at the block of a new snapshot.
      const buildPlan = async () => {
        const now = await readPositionNow();
        const { marketNow, positionNow } = now;
        const walletNow = await queryClient.query({
          ...walletLendWalletQueryOptions(readArgs, address),
          staleTime: 0,
        });
        const debtNow = positionNow.debtAssets;
        const { repay, refusal } = checkRepayAtSend({
          amount,
          chosenWholeDebt,
          debt: debtNow,
          borrowShares: positionNow.borrowShares,
          balance: isNative
            ? walletNow.balances.native
            : walletNow.balances.loanToken,
          gasReserve,
          isPaused: marketNow.isPaused,
        });
        if (refusal !== undefined) throw new TxWouldRevertError(refusal);
        invariant(debtNow !== undefined, 'the repay was checked with a debt');

        const isWholeDebt = repay.amount.kind === 'all';
        const withdrawal = checkCollateralNow(
          now,
          shownCollateral,
          isWholeDebt ? 0n : debtNow - amount,
        );
        if (withdrawal.refusal !== undefined)
          throw new TxWouldRevertError(withdrawal.refusal);
        const { collateral } = withdrawal;

        const bundledRepay = {
          amount: isWholeDebt ? ({ kind: 'all' } as const) : repay.amount,
          budget: repay.budget,
          isNative,
        };
        const bundle = { core, market, bundler, account: address };

        // The bundle cannot be run before its steps. A part of it that needs
        // none of them can: it fails for the same reasons.
        const standIns: SentRepayWithdraw['standIns'] = [];
        // a repay in native ETH needs no approval
        if (isNative)
          standIns.push({
            call: buildLendRepayWithdrawBundle({
              ...bundle,
              repay: bundledRepay,
            }).call,
            tokenSymbol: token,
          });
        // a withdrawal the present debt allows passes with less debt too
        const limitNow = getCollateralWithdrawLimit(marketNow, {
          collateral: positionNow.collateral,
          buckets: positionNow.buckets,
          debt: debtNow,
        });
        const isAllowedNow =
          !marketNow.isFrozen &&
          !!limitNow &&
          getCollateralToSend({
            shownCollateral: collateral,
            isStEth,
            limit: limitNow,
          }).collateral === collateral;
        if (isAllowedNow)
          standIns.push({
            call: buildLendWithdrawCollateral({
              core,
              market,
              account: address,
              assets: collateral,
            }).call,
            tokenSymbol: collateralToken,
          });
        sent = { collateral, isWholeDebt, standIns };

        return buildLendRepayWithdrawBundle({
          ...bundle,
          repay: bundledRepay,
          withdrawCollateral: collateral,
          isCollateralPaidInStEth: isStEth,
        });
      };

      const checkBeforeSubmit = async (phase: LendCheckPhase) => {
        invariant(sent, 'the plan is built first');
        if (phase === 'beforeSteps') {
          for (const standIn of sent.standIns)
            await assertDirectCallPasses({
              publicClient,
              account: address,
              phase,
              ...standIn,
            });
          return;
        }
        // The steps took time, and the price moves. The collateral is held
        // to the limit of the position as it is now.
        const now = await readPositionNow();
        const debt = getDebtLeftAtCall({
          amount,
          isWholeDebt: sent.isWholeDebt,
          debt: now.positionNow.debtAssets,
        });
        if (debt.refusal !== undefined)
          throw new TxWouldRevertError(debt.refusal);
        // the interest of a few blocks moves the limit within its allowance
        const again = checkCollateralNow(now, sent.collateral, debt.debtLeft);
        if (again.refusal !== undefined)
          throw new TxWouldRevertError(again.refusal);
      };

      const renderAmounts = (repaid: bigint, collateral: bigint) => (
        <Stack gap={8} align="center">
          <span>
            Repay{' '}
            <TxAmount
              symbol={token}
              amount={repaid}
              decimals={market.loanDecimals}
            />
          </span>
          <span>
            Withdraw collateral{' '}
            <TxAmount
              symbol={collateralToken}
              amount={collateral}
              decimals={market.collateralDecimals}
            />
          </span>
        </Stack>
      );
      const amountLine = renderAmounts(amount, collateralAmount);

      const { isSuccess } = await sendLendPlan({
        kind: 'lend-repay-withdraw',
        chainId: deployment.chainId,
        account: address,
        plan: buildPlan,
        action: 'Repay & Withdraw collateral',
        amountLine,
        submitTitles: {
          sign: 'Confirm repay and collateral withdrawal',
          pending: 'Repay and collateral withdrawal in progress',
        },
        getApprovalLine: (approval) => (
          <TxAmount
            symbol={token}
            amount={approval.amount}
            decimals={market.loanDecimals}
          />
        ),
        // the debt closed in the block, and the stETH that arrived
        success: (logs) => {
          const repaid =
            logs &&
            readLendRepaidAssets({
              logs,
              core,
              marketId: market.marketId,
              onBehalf: address,
              callers: listLendCallers(address, bundler),
            });
          const stEthReceived =
            logs && isStEth
              ? readLendTokenReceived({
                  logs,
                  token: bundler.stEth,
                  sender: bundler.generalAdapter,
                  receiver: address,
                })
              : undefined;
          // without stETH the collateral that left is the amount that was sent
          const collateralSent = isStEth ? undefined : sent?.collateral;
          return {
            title: 'Transaction submitted',
            subTitle: renderAmounts(
              repaid || amount,
              stEthReceived || collateralSent || collateralAmount,
            ),
          };
        },
        tokenSymbol: token,
        analytics,
        checkBeforeSubmit,
        onRetry,
      });
      return isSuccess;
    },
    [
      readArgs,
      collateralTokens,
      address,
      sendLendPlan,
      queryClient,
      analytics,
      onRetry,
    ],
  );
};
