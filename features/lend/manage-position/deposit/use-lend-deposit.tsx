import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  buildLendDeposit,
  buildLendDepositNative,
  publicLendMarketQuery,
  useSendLendPlan,
  type LendMarketReadArgs,
  type SendLendPlanArgs,
} from 'modules/lend';
import { readFreshPublicQuery } from 'modules/query';
import { TxWouldRevertError, useDappStatus } from 'modules/web3';
import { TxAmount } from 'shared/transaction-stage-modal';

import { getLendLoanTokens } from '../loan-tokens';

import type { LendDepositFormValidatedValues } from './types';

const BAD_DEBT_APPEARED =
  'The market now has bad debt. Read the warning in the form and try again.';
const BAD_DEBT_UNKNOWN =
  'Could not read the state of the market. Try again in a moment.';

type UseLendDepositArgs = {
  // undefined without a deployment on the chain
  readArgs: LendMarketReadArgs | undefined;
  analytics?: SendLendPlanArgs['analytics'];
  onRetry?: () => void;
};

/** deposits the loan token into the vault of the market */
export const useLendDeposit = ({
  readArgs,
  analytics,
  onRetry,
}: UseLendDepositArgs) => {
  const sendLendPlan = useSendLendPlan();
  const queryClient = useQueryClient();
  const { address } = useDappStatus();

  return useCallback(
    async ({
      amount,
      token,
      isBadDebtAccepted,
    }: LendDepositFormValidatedValues) => {
      invariant(readArgs && address, 'needs a market and a connected wallet');
      const { deployment, market } = readArgs;
      const { bundler } = deployment;
      invariant(
        getLendLoanTokens(market, bundler).includes(token),
        'the market does not take this token',
      );

      let plan;
      if (token === TOKEN_SYMBOLS.eth) {
        invariant(bundler, 'native ETH needs the bundler');
        plan = buildLendDepositNative({
          market,
          bundler,
          account: address,
          assets: amount,
        });
      } else {
        plan = buildLendDeposit({ market, account: address, assets: amount });
      }

      const amountLine = (
        <TxAmount
          symbol={token}
          amount={amount}
          decimals={market.loanDecimals}
        />
      );

      // Bad debt can appear while the form is open. A lender who has not
      // accepted it goes back to the form, which then shows the warning.
      const checkBeforeSubmit = async () => {
        if (isBadDebtAccepted) return;
        // the fresh read also updates the form
        const { hasBadDebt } = await readFreshPublicQuery(
          queryClient,
          publicLendMarketQuery(readArgs),
        );
        if (hasBadDebt === undefined)
          throw new TxWouldRevertError(BAD_DEBT_UNKNOWN);
        if (hasBadDebt) throw new TxWouldRevertError(BAD_DEBT_APPEARED);
      };

      const { isSuccess } = await sendLendPlan({
        kind: 'lend-deposit',
        chainId: deployment.chainId,
        account: address,
        plan,
        action: 'Deposit',
        amountLine,
        submitTitles: {
          sign: 'Confirm deposit',
          pending: 'Deposit in progress',
        },
        getApprovalLine: (approval) => (
          <TxAmount
            symbol={token}
            amount={approval.amount}
            decimals={market.loanDecimals}
          />
        ),
        success: { title: 'Deposit submitted', subTitle: amountLine },
        tokenSymbol: token,
        analytics,
        checkBeforeSubmit,
        onRetry,
      });
      return isSuccess;
    },
    [readArgs, address, sendLendPlan, queryClient, analytics, onRetry],
  );
};
