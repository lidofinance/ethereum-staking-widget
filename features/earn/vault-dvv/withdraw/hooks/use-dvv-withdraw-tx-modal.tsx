import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  useTxModalStages,
  type TxStageKit,
} from 'shared/transaction-stage-modal';

import type { Hash } from 'viem';

const getTxModalStagesWithdraw = (stage: TxStageKit) => ({
  ...stage.general,

  signApproval: (amount: bigint) =>
    stage.sign({
      title: 'Confirm unlocking',
      amount,
      symbol: TOKEN_SYMBOLS.dvsteth,
    }),

  pendingApproval: (amount: bigint, txHash?: Hash) =>
    stage.pending({
      title: 'Unlocking in progress',
      amount,
      symbol: TOKEN_SYMBOLS.dvsteth,
      txHash,
    }),

  sign: (amount: bigint, _willReceive: bigint) =>
    stage.sign({
      title: 'You are requesting withdrawal',
      amount,
      symbol: TOKEN_SYMBOLS.dvsteth,
    }),

  pending: (
    amount: bigint,
    _willReceive: bigint,
    txHash?: Hash,
    isAA?: boolean,
  ) =>
    stage.pending({
      title: 'Sending withdrawal request',
      amount,
      symbol: TOKEN_SYMBOLS.dvsteth,
      txHash,
      isAA,
    }),

  // the balance is missing when its read failed after the tx settled
  success: (newBalance: bigint | undefined, txHash?: Hash) =>
    stage.success(
      newBalance !== undefined
        ? {
            title: 'Your new balance',
            amount: newBalance,
            symbol: TOKEN_SYMBOLS.wsteth,
            description: 'Withdrawal was successful',
            txHash,
          }
        : { title: `Your ${TOKEN_SYMBOLS.wsteth} balance was updated`, txHash },
    ),
});

export const useTxModalStagesDVVWithdraw = () =>
  useTxModalStages(getTxModalStagesWithdraw);
