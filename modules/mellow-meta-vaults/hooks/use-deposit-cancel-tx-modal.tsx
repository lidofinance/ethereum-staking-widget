import { TOKEN_SYMBOLS, type Token } from 'consts/tokens';
import {
  useTxModalStages,
  type TxStageKit,
} from 'shared/transaction-stage-modal';
import { getTokenDecimals } from 'utils/token-decimals';

import type { Hash } from 'viem';

type StageArgs = {
  operationText: string;
};

const getTxModalStagesRequest = (stage: TxStageKit) => ({
  ...stage.general,

  sign: (amount: bigint, token: Token) =>
    stage.sign({
      title: 'You are cancelling a deposit request',
      amount,
      symbol: TOKEN_SYMBOLS[token],
      decimals: getTokenDecimals(token),
    }),

  pending: (amount: bigint, token: Token, txHash?: Hash, isAA?: boolean) =>
    stage.pending({
      title: 'Cancelling deposit request',
      amount,
      symbol: TOKEN_SYMBOLS[token],
      decimals: getTokenDecimals(token),
      txHash,
      isAA,
    }),

  success: (amount: bigint, token: Token, txHash?: Hash) =>
    stage.success({
      title: 'Deposit request has been cancelled',
      amount,
      symbol: TOKEN_SYMBOLS[token],
      decimals: getTokenDecimals(token),
      txHash,
    }),
});

type UseTxModalStagesDepositCancelArgs = {
  stageOperationArgs: StageArgs;
};

export const useTxModalStagesDepositCancel = (
  _args: UseTxModalStagesDepositCancelArgs,
) => useTxModalStages(getTxModalStagesRequest);
