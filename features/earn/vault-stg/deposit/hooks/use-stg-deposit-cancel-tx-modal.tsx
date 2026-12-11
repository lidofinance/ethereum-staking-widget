import { getTokenSymbol, type TokenSymbol } from 'utils/get-token-symbol';
import {
  useTxModalStages,
  type TxStageKit,
} from 'shared/transaction-stage-modal';

import type { Hash } from 'viem';

const getTxModalStagesRequest = (stage: TxStageKit) => ({
  ...stage.general,

  sign: (amount: bigint, token: TokenSymbol) =>
    stage.sign({
      title: 'You are cancelling a deposit request',
      amount,
      symbol: getTokenSymbol(token),
    }),

  pending: (
    amount: bigint,
    token: TokenSymbol,
    txHash?: Hash,
    isAA?: boolean,
  ) =>
    stage.pending({
      title: 'Cancelling deposit request',
      amount,
      symbol: getTokenSymbol(token),
      txHash,
      isAA,
    }),

  success: (amount: bigint, token: TokenSymbol, txHash?: Hash) =>
    stage.success({
      title: 'Deposit request has been cancelled',
      amount,
      symbol: getTokenSymbol(token),
      txHash,
    }),
});

export const useTxModalStagesSTGDepositCancel = () =>
  useTxModalStages(getTxModalStagesRequest);
