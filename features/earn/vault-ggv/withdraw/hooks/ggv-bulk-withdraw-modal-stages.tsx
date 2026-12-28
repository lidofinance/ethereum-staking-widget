import { TOKEN_SYMBOLS } from 'consts/tokens';
import { FormatToken } from 'shared/formatters';
import {
  TxAmount,
  txFlowModalStages,
  txOutcomeTexts,
  txStepTexts,
  type TransactionModalContent,
  type TxFlowModalStagesArgs,
} from 'shared/transaction-stage-modal';

import { GGV_TOKEN_SYMBOL } from '../../consts';

export const GGV_WITHDRAW_STEP = 'withdraw';

const sharesLine = (amount: bigint) => (
  <TxAmount amount={amount} symbol={GGV_TOKEN_SYMBOL} />
);

/** the WETH amount is the balance change; without it, only the burned GG */
export const ggvWithdrawSuccessContent = (
  amount: bigint,
  received: bigint | undefined,
): TransactionModalContent => ({
  title: 'Withdrawal was successful',
  subTitle: received !== undefined && (
    <TxAmount amount={received} symbol={TOKEN_SYMBOLS.weth} />
  ),
  description: (
    <>
      You exchanged <FormatToken amount={amount} symbol={GGV_TOKEN_SYMBOL} />{' '}
      for {TOKEN_SYMBOLS.weth}
    </>
  ),
});

type GGVWithdrawModalStagesArgs<TData> = Pick<
  TxFlowModalStagesArgs<TData>,
  'dispatch' | 'chainId' | 'retry' | 'success'
> & {
  /** the GG shares to burn */
  amount: bigint;
};

export const ggvWithdrawModalStages = <TData,>({
  amount,
  ...args
}: GGVWithdrawModalStagesArgs<TData>) =>
  txFlowModalStages<TData>({
    ...txOutcomeTexts('Withdrawal', sharesLine(amount)),
    ...args,
    steps: {
      [GGV_WITHDRAW_STEP]: txStepTexts(
        { sign: 'You are withdrawing', pending: 'Withdrawal in progress' },
        sharesLine(amount),
      ),
    },
  });
