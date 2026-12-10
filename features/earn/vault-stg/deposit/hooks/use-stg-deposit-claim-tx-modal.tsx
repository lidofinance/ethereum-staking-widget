import {
  useTxModalStages,
  type TxStageKit,
} from 'shared/transaction-stage-modal';

import { STG_TOKEN_SYMBOL } from '../../consts';

import type { Hash } from 'viem';

const getTxModalStagesRequest = (stage: TxStageKit) => ({
  ...stage.general,

  sign: (amount: bigint) =>
    stage.sign({ title: 'You are claiming', amount, symbol: STG_TOKEN_SYMBOL }),

  pending: (amount: bigint, txHash?: Hash, isAA?: boolean) =>
    stage.pending({
      title: 'Claiming in progress',
      amount,
      symbol: STG_TOKEN_SYMBOL,
      txHash,
      isAA,
    }),

  success: (amount: bigint, txHash?: Hash) =>
    stage.success({
      title: 'Claim complete',
      amount,
      symbol: STG_TOKEN_SYMBOL,
      txHash,
    }),
});

export const useTxModalStagesSTGDepositClaim = () =>
  useTxModalStages(getTxModalStagesRequest);
