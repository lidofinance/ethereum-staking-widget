import { useCallback, useState } from 'react';
import { encodeFunctionData, WalletClient } from 'viem';
import invariant from 'tiny-invariant';

import { Token } from 'consts/tokens';
import { useDappStatus, useLidoSDK, useTxFlow } from 'modules/web3';
import { MATOMO_EVENT_TYPE } from 'consts/matomo';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { TxModalStages } from '../types/tx-modal-stages';
import { AsyncDepositQueueGetter } from '../types/deposit-queue-getter';
import { AsyncDepositQueueWritableContract } from '../types/contracts';
import type { TxRetryHandler } from 'shared/transaction-stage-modal';

const STEP = { cancel: 'cancel' } as const;

type DepositCancelData = {
  depositQueue: AsyncDepositQueueWritableContract;
};

type UseDepositCancelArgs<DepositQueueToken extends string> = {
  depositQueueGetter: AsyncDepositQueueGetter<DepositQueueToken>;
  txModalStages: TxModalStages;
  refetchTokenBalance: (token: DepositQueueToken) => unknown;
  onRetry?: TxRetryHandler;
  matomoEventStart?: MATOMO_EVENT_TYPE;
  matomoEventSuccess?: MATOMO_EVENT_TYPE;
};

export const useDepositCancel = <DepositQueueToken extends string>({
  depositQueueGetter,
  txModalStages,
  refetchTokenBalance,
  onRetry,
  matomoEventStart,
  matomoEventSuccess,
}: UseDepositCancelArgs<DepositQueueToken>) => {
  const { address } = useDappStatus();
  const { core } = useLidoSDK();
  const txFlow = useTxFlow();

  const [isCanceling, setIsCanceling] = useState(false);

  const cancel = useCallback(
    async (amount: bigint, token: Token) => {
      if (matomoEventStart) trackMatomoEvent(matomoEventStart);

      try {
        setIsCanceling(true);
        const { isSuccess } = await txFlow<DepositCancelData>({
          // built inside the flow, so a failure goes to onFailure
          prepare: async () => {
            invariant(address, 'Address is not available');
            return {
              depositQueue: depositQueueGetter({
                publicClient: core.publicClient,
                walletClient: core.walletClient as WalletClient,
                token: token as DepositQueueToken,
              }),
            };
          },
          callsFn: async ({ data: { depositQueue } }) => [
            {
              stepId: STEP.cancel,
              to: depositQueue.address,
              data: encodeFunctionData({
                abi: depositQueue.abi,
                functionName: 'cancelDepositRequest',
              }),
            },
          ],
          sendStep: async (_step, txStagesCallback, { data }) => {
            const { depositQueue } = data;
            await core.performTransaction({
              getGasLimit: (opts) =>
                depositQueue.estimateGas.cancelDepositRequest(opts),
              sendTransaction: (opts) =>
                depositQueue.write.cancelDepositRequest(opts as never), // TODO: fix opts type
              callback: txStagesCallback,
            });
          },
          onSign: () => {
            txModalStages.sign(amount, token);
          },
          onReceipt: ({ txHashOrCallId, isAA }) => {
            txModalStages.pending(amount, token, txHashOrCallId, isAA);
          },
          onSuccess: async ({ txHash }) => {
            txModalStages.success(amount, token, txHash);
            await refetchTokenBalance(token as DepositQueueToken);
            if (matomoEventSuccess) trackMatomoEvent(matomoEventSuccess);
          },
          onFailure: ({ error }) => {
            console.error(error);
            txModalStages.failed(error, onRetry);
          },
        });

        return isSuccess;
      } finally {
        setIsCanceling(false);
      }
    },
    [
      address,
      core,
      depositQueueGetter,
      onRetry,
      refetchTokenBalance,
      txFlow,
      txModalStages,
      matomoEventStart,
      matomoEventSuccess,
    ],
  );

  return { cancel, isCanceling };
};
