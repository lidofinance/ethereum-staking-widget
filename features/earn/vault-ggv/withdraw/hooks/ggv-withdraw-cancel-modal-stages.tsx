import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  TxAmount,
  txFlowModalStages,
  txOutcomeTexts,
  txStepTexts,
  type TransactionModalContent,
  type TxFlowModalStagesArgs,
} from 'shared/transaction-stage-modal';

import { GGV_TOKEN_SYMBOL } from '../../consts';

export const GGV_CANCEL_STEP = 'cancel';

// the request shows in wstETH, the cancel gives the GG back
const requestLine = (amount: bigint) => (
  <TxAmount amount={amount} symbol={TOKEN_SYMBOLS.wsteth} />
);

/** undefined `newBalance`: its read failed after the tx settled */
export const ggvCancelSuccessContent = (
  newBalance: bigint | undefined,
): TransactionModalContent =>
  newBalance !== undefined
    ? {
        title: 'Your new balance',
        subTitle: <TxAmount amount={newBalance} symbol={GGV_TOKEN_SYMBOL} />,
        description: 'Withdrawal cancel was successful',
      }
    : { title: 'Withdrawal cancelled' };

type GGVCancelModalStagesArgs<TData> = Pick<
  TxFlowModalStagesArgs<TData>,
  'dispatch' | 'chainId' | 'success'
> & {
  /** the request's amount in wstETH */
  amount: bigint;
};

export const ggvCancelModalStages = <TData,>({
  amount,
  ...args
}: GGVCancelModalStagesArgs<TData>) =>
  txFlowModalStages<TData>({
    ...txOutcomeTexts('Cancellation', requestLine(amount)),
    ...args,
    steps: {
      [GGV_CANCEL_STEP]: txStepTexts(
        {
          sign: 'You are cancelling a withdrawal',
          pending: 'Cancelling withdrawal',
        },
        requestLine(amount),
      ),
    },
  });
