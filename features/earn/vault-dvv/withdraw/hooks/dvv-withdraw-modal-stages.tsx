import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  TxAmount,
  txFlowModalStages,
  txOutcomeTexts,
  txStepTexts,
  type TransactionModalContent,
  type TxFlowModalStagesArgs,
} from 'shared/transaction-stage-modal';

import { DVV_TOKEN_SYMBOL } from '../../consts';

export const DVV_WITHDRAW_STEP = 'withdraw';

const sharesLine = (amount: bigint) => (
  <TxAmount amount={amount} symbol={DVV_TOKEN_SYMBOL} />
);

/** undefined `newBalance`: its read failed after the tx settled */
export const dvvWithdrawSuccessContent = (
  newBalance: bigint | undefined,
): TransactionModalContent =>
  newBalance !== undefined
    ? {
        title: 'Your new balance',
        subTitle: (
          <TxAmount amount={newBalance} symbol={TOKEN_SYMBOLS.wsteth} />
        ),
        description: 'Withdrawal was successful',
      }
    : { title: `Your ${TOKEN_SYMBOLS.wsteth} balance was updated` };

type DVVWithdrawModalStagesArgs<TData> = Pick<
  TxFlowModalStagesArgs<TData>,
  'dispatch' | 'chainId' | 'retry' | 'success'
> & {
  /** the DVstETH shares to redeem */
  amount: bigint;
};

export const dvvWithdrawModalStages = <TData,>({
  amount,
  ...args
}: DVVWithdrawModalStagesArgs<TData>) =>
  txFlowModalStages<TData>({
    ...txOutcomeTexts('Withdrawal', sharesLine(amount)),
    ...args,
    steps: {
      [DVV_WITHDRAW_STEP]: txStepTexts(
        {
          sign: 'You are requesting withdrawal',
          pending: 'Sending withdrawal request',
        },
        sharesLine(amount),
      ),
    },
  });
