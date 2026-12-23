import { useCallback } from 'react';
import { getContract } from 'viem';
import invariant from 'tiny-invariant';

import { TOKEN_SYMBOLS } from 'consts/tokens';

import {
  LEND_VAULT_ABI,
  findLendCallRevertMessage,
  useSendLendPlan,
  type LendMarketReadArgs,
  type SendLendPlanArgs,
} from 'modules/lend';
import { TxWouldRevertError, useDappStatus } from 'modules/web3';
import { TxAmount } from 'shared/transaction-stage-modal';

import { getLendLoanTokens } from '../loan-tokens';
import { buildLendWithdrawPlan } from './withdraw-plan';

import type { LendWithdrawFormValidatedValues } from './types';

const NO_DEPOSIT = 'There is no deposit to withdraw.';
const DEPOSIT_CHANGED = 'Your deposit changed. Check the amount and try again.';

type UseLendWithdrawArgs = {
  // undefined without a deployment on the chain
  readArgs: LendMarketReadArgs | undefined;
  analytics?: SendLendPlanArgs['analytics'];
  onRetry?: () => void;
};

export type LendWithdrawArgs = LendWithdrawFormValidatedValues & {
  /** the form showed the amount as the whole deposit */
  isWholeDeposit: boolean;
  /** the shares of the account as the form read them */
  shownShares: bigint | undefined;
};

/** withdraws the deposit of the lender from the vault of the market */
export const useLendWithdraw = ({
  readArgs,
  analytics,
  onRetry,
}: UseLendWithdrawArgs) => {
  const sendLendPlan = useSendLendPlan();
  const { address } = useDappStatus();

  return useCallback(
    async ({
      amount,
      token,
      isWholeDeposit,
      shownShares,
    }: LendWithdrawArgs) => {
      invariant(readArgs && address, 'needs a market and a connected wallet');
      const { publicClient, deployment, market } = readArgs;
      const { bundler } = deployment;
      invariant(
        getLendLoanTokens(market, bundler).includes(token),
        'the market does not pay in this token',
      );
      const isNative = token === TOKEN_SYMBOLS.eth;
      // the token the vault itself pays in
      const vaultToken = getLendLoanTokens(market, undefined)[0];
      invariant(vaultToken, 'the market has a loan token the form knows');
      const vault = getContract({
        abi: LEND_VAULT_ABI,
        address: market.vault,
        client: publicClient,
      }).read;

      // The shares are read when the transaction starts: the form holds the
      // ones of its last poll. The whole deposit leaves by shares, so the
      // amount the form showed is right only for the shares it read.
      const readShares = async () => {
        const shares = await vault.balanceOf([address]);
        if (!shares) throw new TxWouldRevertError(NO_DEPOSIT);
        if (isWholeDeposit && shares !== shownShares)
          throw new TxWouldRevertError(DEPOSIT_CHANGED);
        return shares;
      };

      const buildPlan = async () =>
        buildLendWithdrawPlan({
          market,
          bundler,
          account: address,
          token,
          amount,
          isWholeDeposit,
          shares: await readShares(),
          readSharesForAmount: () => vault.previewWithdraw([amount]),
        });

      // The call through the bundler cannot be run before its approval.
      // The same exit straight from the vault can: it fails for the same
      // reasons, so the approval is not sent for a call that cannot pass.
      const checkVaultExit = async () => {
        const { call } = await buildLendWithdrawPlan({
          market,
          bundler,
          account: address,
          token: vaultToken,
          amount,
          isWholeDeposit,
          shares: await readShares(),
          readSharesForAmount: () => vault.previewWithdraw([amount]),
        });
        const revertMessage = await findLendCallRevertMessage({
          publicClient,
          account: address,
          call,
          tokenSymbol: token,
        });
        if (revertMessage) throw new TxWouldRevertError(revertMessage);
      };

      const amountLine = (
        <TxAmount
          symbol={token}
          amount={amount}
          decimals={market.loanDecimals}
        />
      );

      const { isSuccess } = await sendLendPlan({
        kind: 'lend-withdraw',
        chainId: deployment.chainId,
        account: address,
        plan: buildPlan,
        action: 'Withdraw',
        amountLine,
        submitTitles: {
          sign: 'Confirm withdrawal',
          pending: 'Withdrawal in progress',
        },
        // the approval is of the share token of the vault, not of the amount
        getApprovalLine: () => null,
        success: { title: 'Withdraw submitted', subTitle: amountLine },
        tokenSymbol: token,
        analytics,
        checkBeforeSubmit: isNative ? checkVaultExit : undefined,
        onRetry,
      });
      return isSuccess;
    },
    [readArgs, address, sendLendPlan, analytics, onRetry],
  );
};
