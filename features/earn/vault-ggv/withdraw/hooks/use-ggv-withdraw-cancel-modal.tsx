import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  useTxModalStages,
  type TxStageKit,
} from 'shared/transaction-stage-modal';

import { GGV_TOKEN_SYMBOL } from '../../consts';

import type { Hash } from 'viem';

// the request shows in wstETH, the cancel gives the GG back
const getTxModalStagesCancel = (stage: TxStageKit) => ({
  ...stage.general,

  sign: (amount: bigint, _willReceive: bigint) =>
    stage.sign({
      title: 'You are cancelling a withdrawal',
      amount,
      symbol: TOKEN_SYMBOLS.wsteth,
    }),

  pending: (
    amount: bigint,
    _willReceive: bigint,
    txHash?: Hash,
    isAA?: boolean,
  ) =>
    stage.pending({
      title: 'Cancelling withdrawal',
      amount,
      symbol: TOKEN_SYMBOLS.wsteth,
      txHash,
      isAA,
    }),

  // the balance is missing when its read failed after the tx settled
  success: (newBalance?: bigint, txHash?: Hash) =>
    stage.success(
      newBalance !== undefined
        ? {
            title: 'Your new balance',
            amount: newBalance,
            symbol: GGV_TOKEN_SYMBOL,
            description: 'Withdrawal cancel was successful',
            txHash,
          }
        : { title: 'Withdrawal cancelled', txHash },
    ),
});

export const useTxModalStagesGGVWithdrawalCancel = () =>
  useTxModalStages(getTxModalStagesCancel);
