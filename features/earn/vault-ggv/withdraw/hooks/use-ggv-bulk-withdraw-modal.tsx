import { TOKEN_SYMBOLS } from 'consts/tokens';
import { FormatToken } from 'shared/formatters';
import {
  useTxModalStages,
  type TxStageKit,
} from 'shared/transaction-stage-modal';

import { GGV_TOKEN_SYMBOL } from '../../consts';

import type { Hash } from 'viem';

const getTxModalStagesBulkWithdraw = (stage: TxStageKit) => ({
  ...stage.general,

  sign: (amount: bigint, _willReceive: bigint) =>
    stage.sign({
      title: 'You are withdrawing',
      amount,
      symbol: GGV_TOKEN_SYMBOL,
    }),

  pending: (
    amount: bigint,
    _willReceive: bigint,
    txHash?: Hash,
    isAA?: boolean,
  ) =>
    stage.pending({
      title: 'Withdrawal in progress',
      amount,
      symbol: GGV_TOKEN_SYMBOL,
      txHash,
      isAA,
    }),

  // the WETH amount is the balance change; without it, only the burned GG
  success: (amount: bigint, received?: bigint, txHash?: Hash) =>
    stage.success({
      title: 'Withdrawal was successful',
      ...(received != null && { amount: received, symbol: TOKEN_SYMBOLS.weth }),
      description: (
        <>
          You exchanged{' '}
          <FormatToken amount={amount} symbol={GGV_TOKEN_SYMBOL} /> for{' '}
          {TOKEN_SYMBOLS.weth}
        </>
      ),
      txHash,
    }),
});

export const useTxModalStagesGGVBulkWithdraw = () =>
  useTxModalStages(getTxModalStagesBulkWithdraw);
