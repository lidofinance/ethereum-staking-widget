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
  { token, willReceiveToken }: StageOperationArgs,
) => ({
  ...stage.general,

  sign: (amount: bigint) =>
    stage.sign({
      title: 'You are requesting withdrawal',
      amount,
      symbol: token,
      decimals: getTokenDecimals(token),
    }),

  pending: (amount: bigint, txHash?: Hash, isAA?: boolean) =>
    stage.pending({
      title: 'Sending withdrawal request',
      amount,
      symbol: token,
      decimals: getTokenDecimals(token),
      txHash,
      isAA,
    }),

  instantWithdrawalUnavailable: () =>
    stage.show({
      type: 'error',
      title: 'Instant withdrawal is no longer available',
      description:
        "Either the instant-withdrawal buffer was depleted or the vault's price feed went out of date while your transaction was being signed. You can try again in a few minutes, or withdraw now using the standard flow.",
    }),

  success: (amount: bigint, txHash?: Hash, isInstant?: boolean) =>
    stage.success(
      isInstant
        ? {
            title: 'Withdrawal completed',
            amount,
            symbol: token,
            decimals: getTokenDecimals(token),
            description: 'Withdrawn instantly',
            txHash,
          }
        : {
            title: 'Withdrawal request has been sent',
            amount,
            symbol: token,
            decimals: getTokenDecimals(token),
            description: `Your ${willReceiveToken} will be ready to claim shortly`,
            txHash,
          },
    ),
});

type UseTxModalStagesWithdrawArgs = {
  stageOperationArgs: StageOperationArgs;
};

export const useTxModalStagesWithdraw = ({
  stageOperationArgs,
}: UseTxModalStagesWithdrawArgs) =>
  useTxModalStages((stage) =>
    getTxModalStagesRequest(stage, stageOperationArgs),
  );
