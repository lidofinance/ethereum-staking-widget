import { useCallback } from 'react';
import { getContract } from 'viem';
import invariant from 'tiny-invariant';

import { TOKEN_SYMBOLS } from 'consts/tokens';

import {
  LEND_VAULT_ABI,
  buildLendRedeem,
  buildLendWithdraw,
  readLendWithdrawnAssets,
  useSendLendPlan,
  type LendCheckPhase,
  type LendMarketReadArgs,
  type SendLendPlanArgs,
} from 'modules/lend';
import { TxWouldRevertError, useDappStatus } from 'modules/web3';
import { TxAmount } from 'shared/transaction-stage-modal';

import { assertDirectCallPasses } from '../../utils/direct-call-check';
import { getLendLoanTokens } from '../loan-tokens';
import { buildLendWithdrawPlan } from './withdraw-plan';
import { DEPOSIT_CHANGED } from './withdraw-texts';

import type { LendWithdrawFormValidatedValues } from './types';

const NO_DEPOSIT = 'There is no deposit to withdraw.';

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
        'the market has no such loan token',
      );
      const isNative = token === TOKEN_SYMBOLS.eth;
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
      const checkVaultExit = async (phase: LendCheckPhase) => {
        const shares = await readShares();
        const { call } = isWholeDeposit
          ? buildLendRedeem({ market, account: address, shares })
          : buildLendWithdraw({ market, account: address, assets: amount });
        await assertDirectCallPasses({
          publicClient,
          account: address,
          call,
          tokenSymbol: token,
          phase,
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
        // a withdrawal of the whole deposit gives what the shares are worth in the block
        success: (logs) => {
          const withdrawn =
            logs &&
            readLendWithdrawnAssets({
              logs,
              vault: market.vault,
              owner: address,
            });
          return {
            title: 'Withdraw submitted',
            subTitle: renderAmount(withdrawn || amount),
          };
        },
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
