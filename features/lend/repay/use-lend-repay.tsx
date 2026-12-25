import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  publicLendMarketQuery,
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

import type { LendRepayFormValidatedValues } from './types';

type UseLendRepayArgs = {
  // undefined without a deployment on the chain
  readArgs: LendMarketReadArgs | undefined;
  analytics?: SendLendPlanArgs['analytics'];
  onRetry?: () => void;
};

type LendRepayArgs = Omit<LendRepayFormValidatedValues, 'chosenWholeDebt'> & {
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
        const { repay, refusal } = checkRepayAtSend({
          amount,
          chosenWholeDebt,
          debt: positionNow.debtAssets,
          borrowShares: positionNow.borrowShares,
          balance: isNative
            ? walletNow.balances.native
            : walletNow.balances.loanToken,
          gasReserve,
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

      const amountLine = (
        <TxAmount
          symbol={token}
          amount={amount}
          decimals={market.loanDecimals}
        />
      );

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
        success: { title: 'Repay submitted', subTitle: amountLine },
        tokenSymbol: token,
        analytics,
        onRetry,
      });
      return isSuccess;
    },
    [readArgs, address, sendLendPlan, queryClient, analytics, onRetry],
  );
};
