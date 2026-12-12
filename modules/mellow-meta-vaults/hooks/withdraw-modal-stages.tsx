import { getTokenSymbol } from 'utils/get-token-symbol';
import {
  txFlowModalStages,
  txOutcomeTexts,
  txStepTexts,
  type TransactionModalContent,
  type TxFlowModalStagesArgs,
} from 'shared/transaction-stage-modal';

import { vaultTxAmount } from './deposit-modal-stages';

/** shown when an instant redemption failed and the buffer is gone since */
export const INSTANT_WITHDRAWAL_UNAVAILABLE: TransactionModalContent = {
  title: 'Instant withdrawal is no longer available',
  description:
    "Either the instant-withdrawal buffer was depleted or the vault's price feed went out of date while your transaction was being signed. You can try again in a few minutes, or withdraw now using the standard flow.",
};

type WithdrawModalStagesArgs<TData> = Pick<
  TxFlowModalStagesArgs<TData>,
  'dispatch' | 'chainId' | 'retry'
> & {
  /** the one step of a withdrawal */
  stepId: string;
  /** the shares to redeem */
  amount: bigint;
  /** the vault's share token, by its key */
  token: string;
  /** the token the success stage says to claim later */
  willReceiveToken: string;
  /** the instant (sync) queue took the redemption */
  isInstant: (data: TData | undefined) => boolean;
};

/** the stages of a vault withdrawal */
export const withdrawModalStages = <TData,>({
  stepId,
  amount,
  token,
  willReceiveToken,
  isInstant,
  ...args
}: WithdrawModalStagesArgs<TData>) => {
  const amountLine = vaultTxAmount(amount, token);
  return txFlowModalStages<TData>({
    ...txOutcomeTexts('Withdrawal', amountLine),
    ...args,
    steps: {
      [stepId]: txStepTexts(
        {
          sign: 'You are requesting withdrawal',
          pending: 'Sending withdrawal request',
        },
        amountLine,
      ),
    },
    success: ({ data }) =>
      isInstant(data)
        ? {
            title: 'Withdrawal completed',
            subTitle: amountLine,
            description: 'Withdrawn instantly',
          }
        : {
            title: 'Withdrawal request has been sent',
            subTitle: amountLine,
            description: `Your ${getTokenSymbol(willReceiveToken)} will be ready to claim shortly`,
          },
  });
};
