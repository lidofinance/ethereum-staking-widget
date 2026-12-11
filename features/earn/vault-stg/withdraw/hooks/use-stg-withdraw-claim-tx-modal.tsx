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
      title: 'You are claiming',
      amount,
      symbol: TOKEN_SYMBOLS.wsteth,
    }),

  pending: (amount: bigint, txHash?: Hash, isAA?: boolean) =>
    stage.pending({
      title: 'Claiming in progress',
      amount,
      symbol: TOKEN_SYMBOLS.wsteth,
      txHash,
      isAA,
    }),

  success: (amount: bigint, txHash?: Hash) =>
    stage.success({
      title: 'Claim complete',
      amount,
      symbol: TOKEN_SYMBOLS.wsteth,
      txHash,
    }),
});

export const useTxModalStagesSTGWithdrawClaim = () =>
  useTxModalStages(getTxModalStagesRequest);
