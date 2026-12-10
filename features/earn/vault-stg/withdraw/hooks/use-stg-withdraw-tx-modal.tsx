import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  useTxModalStages,
  type TxStageKit,
} from 'shared/transaction-stage-modal';

import type { Hash } from 'viem';

const getTxModalStagesRequest = (stage: TxStageKit) => ({
  ...stage.general,

  sign: (amount: bigint) =>
    stage.sign({
      title: 'You are requesting withdrawal',
      amount,
      symbol: TOKEN_SYMBOLS.wsteth,
    }),

  pending: (amount: bigint, txHash?: Hash, isAA?: boolean) =>
    stage.pending({
      title: 'Sending withdrawal request',
      amount,
      symbol: TOKEN_SYMBOLS.wsteth,
      txHash,
      isAA,
    }),

  success: (amount: bigint, txHash?: Hash) =>
    stage.success({
      title: 'Withdrawal request has been sent',
      amount,
      symbol: TOKEN_SYMBOLS.wsteth,
      description: `Your ${TOKEN_SYMBOLS.wsteth} will be ready to claim shortly`,
      txHash,
    }),
});

export const useTxModalStagesSTGWithdraw = () =>
  useTxModalStages(getTxModalStagesRequest);
