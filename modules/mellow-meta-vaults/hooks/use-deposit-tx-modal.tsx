import { TOKEN_SYMBOLS, type Token, type TokenSymbol } from 'consts/tokens';
import {
  useTxModalStages,
  type TxStageKit,
} from 'shared/transaction-stage-modal';
import { getTokenDecimals } from 'utils/token-decimals';

import type { Hash } from 'viem';

type StageArgs = {
  willReceiveToken: TokenSymbol;
  operationText: string;
};

const getTxModalStagesRequest = (
  stage: TxStageKit,
  willReceiveToken: TokenSymbol,
) => ({
  ...stage.general,

  signApproval: (amount: bigint, token: Token) =>
    stage.sign({
      title: 'Confirm unlocking',
      amount,
      symbol: TOKEN_SYMBOLS[token],
      decimals: getTokenDecimals(token),
    }),

  pendingApproval: (amount: bigint, token: Token, txHash?: Hash) =>
    stage.pending({
      title: 'Unlocking in progress',
      amount,
      symbol: TOKEN_SYMBOLS[token],
      decimals: getTokenDecimals(token),
      txHash,
    }),

  signWrap: (amount: bigint, token: Token) =>
    stage.sign({
      title: 'Confirm wrapping',
      amount,
      symbol: TOKEN_SYMBOLS[token],
      decimals: getTokenDecimals(token),
    }),

  pendingWrap: (amount: bigint, token: Token, txHash?: Hash) =>
    stage.pending({
      title: 'Wrapping in progress',
      amount,
      symbol: TOKEN_SYMBOLS[token],
      decimals: getTokenDecimals(token),
      txHash,
    }),

  sign: (amount: bigint, token: Token) =>
    stage.sign({
      title: 'Confirm deposit',
      amount,
      symbol: TOKEN_SYMBOLS[token],
      decimals: getTokenDecimals(token),
    }),

  pending: (amount: bigint, token: Token, txHash?: Hash, isAA?: boolean) =>
    stage.pending({
      title: 'Deposit in progress',
      amount,
      symbol: TOKEN_SYMBOLS[token],
      decimals: getTokenDecimals(token),
      txHash,
      isAA,
    }),

  // a deposit into an async queue is a request: "request sent", not a balance
  success: (
    amount: bigint,
    token: Token,
    txHash?: Hash,
    receivedShares?: bigint,
    isAsyncQueue = false,
  ) => {
    if (isAsyncQueue) {
      stage.success({
        title: 'Deposit request has been sent',
        amount,
        symbol: TOKEN_SYMBOLS[token],
        decimals: getTokenDecimals(token),
        txHash,
      });
      return;
    }
    // the shares are missing when their read failed after the tx settled
    stage.success(
      receivedShares !== undefined
        ? {
            title: 'Your new balance',
            amount: receivedShares,
            symbol: willReceiveToken,
            decimals: getTokenDecimals(willReceiveToken),
            description: 'Deposit was successful',
            txHash,
          }
        : { title: 'Deposit successful', txHash },
    );
  },
});

export type DepositTxModalStages = ReturnType<typeof getTxModalStagesRequest>;

type UseTxModalStagesDepositArgs = {
  stageOperationArgs: StageArgs;
  stageApproveArgs: StageArgs;
};

export const useTxModalStagesDeposit = ({
  stageOperationArgs,
}: UseTxModalStagesDepositArgs) =>
  useTxModalStages((stage) =>
    getTxModalStagesRequest(stage, stageOperationArgs.willReceiveToken),
  );
