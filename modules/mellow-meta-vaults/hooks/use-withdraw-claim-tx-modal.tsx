import { type TokenSymbol } from 'consts/tokens';
import {
  useTxModalStages,
  type TxStageKit,
} from 'shared/transaction-stage-modal';
import { getTokenDecimals } from 'utils/token-decimals';

import type { Hash } from 'viem';

type StageOperationArgs = {
  willReceiveToken: TokenSymbol;
  token: TokenSymbol;
  operationText: string;
};

const getTxModalStagesRequest = (
  stage: TxStageKit,
  { willReceiveToken }: StageOperationArgs,
) => ({
  ...stage.general,

  sign: (amount: bigint) =>
    stage.sign({
      title: 'You are claiming',
      amount,
      symbol: willReceiveToken,
      decimals: getTokenDecimals(willReceiveToken),
    }),

  pending: (amount: bigint, txHash?: Hash, isAA?: boolean) =>
    stage.pending({
      title: 'Claiming in progress',
      amount,
      symbol: willReceiveToken,
      decimals: getTokenDecimals(willReceiveToken),
      txHash,
      isAA,
    }),

  success: (amount: bigint, txHash?: Hash) =>
    stage.success({
      title: 'Claim complete',
      amount,
      symbol: willReceiveToken,
      decimals: getTokenDecimals(willReceiveToken),
      txHash,
    }),
});

export const useTxModalStagesWithdrawClaim = (
  stageOperationArgs: StageOperationArgs,
) =>
  useTxModalStages((stage) =>
    getTxModalStagesRequest(stage, stageOperationArgs),
  );
