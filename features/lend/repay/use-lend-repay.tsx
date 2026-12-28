import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import invariant from 'tiny-invariant';
import { erc20Abi } from 'viem';
import { useConfig } from 'wagmi';
import { readContract } from 'wagmi/actions';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  listLendCallers,
  publicLendMarketQuery,
  readLendRepaidAssets,
  useSendLendPlan,
  walletLendPositionQueryOptions,
  walletLendWalletQueryOptions,
  type LendMarketReadArgs,
  type SendLendPlanArgs,
} from 'modules/lend';
import { readFreshPublicQuery } from 'modules/query';
import { TxWouldRevertError, useDappStatus } from 'modules/web3';
import { TxAmount } from 'shared/transaction-stage-modal';

import { getLendBorrowTokens } from '../borrow/borrow-tokens';
import { buildLendRepayPlan } from './repay-plan';
import { checkRepayAtSend } from './repay-rules';

import type { LendLoanToken } from '../manage-position/loan-tokens';

type UseLendRepayArgs = {
  // undefined without a deployment on the chain
  readArgs: LendMarketReadArgs | undefined;
  analytics?: SendLendPlanArgs['analytics'];
  onRetry?: () => void;
};

type LendRepayArgs = {
  amount: bigint;
  token: LendLoanToken;
  /** the debt the user chose to repay whole; none for a part of the debt */
  chosenWholeDebt: bigint | undefined;
  /**
   * The ETH the form keeps for the gas of a repay in native ETH; 0 for a
   * token. Undefined when the gas is not priced.
   */
  gasReserve: bigint | undefined;
};

/** repays the loan of the account in a market */
export const useLendRepay = ({
  readArgs,
  analytics,
  onRetry,
}: UseLendRepayArgs) => {
  const sendLendPlan = useSendLendPlan();
  const queryClient = useQueryClient();
  const wagmiConfig = useConfig();
  const { address } = useDappStatus();

  return useCallback(
    async ({ amount, token, chosenWholeDebt, gasReserve }: LendRepayArgs) => {
      invariant(readArgs && address, 'needs a market and a connected wallet');
      const { deployment, market } = readArgs;
      const { core, bundler } = deployment;
      invariant(
        getLendBorrowTokens(market, bundler).includes(token),
        'the market has no such token',
      );
      const isNative = token === TOKEN_SYMBOLS.eth;

      // The form holds the debt of its last poll, and the debt grows with
      // every block. The position is read at the block of a new snapshot.
      const buildPlan = async () => {
        const marketNow = await readFreshPublicQuery(
          queryClient,
          publicLendMarketQuery(readArgs),
        );
        const [positionNow, walletNow, allowance] = await Promise.all([
          queryClient.query({
            ...walletLendPositionQueryOptions(readArgs, address),
            staleTime: 0,
          }),
          queryClient.query({
            ...walletLendWalletQueryOptions(readArgs, address),
            staleTime: 0,
          }),
          // only the whole debt can use an allowance of another amount
          isNative || chosenWholeDebt === undefined
            ? undefined
            : readContract(wagmiConfig, {
                chainId: deployment.chainId,
                address: market.loanToken,
                abi: erc20Abi,
                functionName: 'allowance',
                args: [address, core],
              }),
        ]);
        const { repay, refusal } = checkRepayAtSend({
          amount,
          chosenWholeDebt,
          debt: positionNow.debtAssets,
          borrowShares: positionNow.borrowShares,
          balance: isNative
            ? walletNow.balances.native
            : walletNow.balances.loanToken,
          gasReserve,
          allowance,
          isPaused: marketNow.isPaused,
        });
        if (refusal !== undefined) throw new TxWouldRevertError(refusal);
        return buildLendRepayPlan({
          core,
          market,
          bundler,
          account: address,
          isNative,
          repay,
        });
      };

      const renderAmount = (assets: bigint) => (
        <TxAmount
          symbol={token}
          amount={assets}
          decimals={market.loanDecimals}
        />
      );
      const amountLine = renderAmount(amount);

      const { isSuccess } = await sendLendPlan({
        kind: 'lend-repay',
        chainId: deployment.chainId,
        account: address,
        plan: buildPlan,
        action: 'Repay',
        amountLine,
        submitTitles: { sign: 'Confirm repay', pending: 'Repay in progress' },
        getApprovalLine: (approval) => (
          <TxAmount
            symbol={token}
            amount={approval.amount}
            decimals={market.loanDecimals}
          />
        ),
        // a repay of the whole debt closes what the debt is in the block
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
          return {
            title: 'Repay submitted',
            subTitle: renderAmount(repaid || amount),
          };
        },
        tokenSymbol: token,
        analytics,
        onRetry,
      });
      return isSuccess;
    },
    [
      readArgs,
      address,
      sendLendPlan,
      queryClient,
      wagmiConfig,
      analytics,
      onRetry,
    ],
  );
};
