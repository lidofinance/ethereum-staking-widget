import { useCallback, useState } from 'react';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { encodeFunctionData, WalletClient } from 'viem';
import invariant from 'tiny-invariant';

import { Token } from 'consts/tokens';
import { MATOMO_EVENT_TYPE } from 'consts/matomo';
import {
  runGuardedSubmit,
  useTxSubmitTools,
} from 'shared/transaction-stage-modal';

import { AsyncDepositQueueGetter } from '../types/deposit-queue-getter';
import { AsyncDepositQueueWritableContract } from '../types/contracts';
import { depositCancelModalStages } from './request-modal-stages';

const STEP = { cancel: 'cancel' } as const;

type DepositCancelData = {
  depositQueue: AsyncDepositQueueWritableContract;
};

type UseDepositCancelArgs<DepositQueueToken extends string> = {
  depositQueueGetter: AsyncDepositQueueGetter<DepositQueueToken>;
  onRetry?: () => void;
  matomoEventStart?: MATOMO_EVENT_TYPE;
  matomoEventSuccess?: MATOMO_EVENT_TYPE;
  // the vault's reads: refetched after every submit, see getVaultRefetchScope
  refetchScope: readonly QueryKey[];
};

export const useDepositCancel = <DepositQueueToken extends string>({
  depositQueueGetter,
  onRetry,
  matomoEventStart,
  matomoEventSuccess,
  refetchScope,
}: UseDepositCancelArgs<DepositQueueToken>) => {
  const tools = useTxSubmitTools();
  const queryClient = useQueryClient();

  const [isCanceling, setIsCanceling] = useState(false);

  const cancel = useCallback(
    async (amount: bigint, token: Token) => {
      invariant(tools, 'needs a connected wallet');
      const { txFlow, lidoSDK, wagmiConfig } = tools;
      const { core } = lidoSDK;

      const stages = depositCancelModalStages<DepositCancelData>({
        dispatch: tools.dispatchTransactionModal,
        chainId: core.chainId,
        retry: onRetry,
        stepId: STEP.cancel,
        amount,
        token,
      });

      try {
        setIsCanceling(true);
        const { isSuccess } = await runGuardedSubmit(
          {
            name: 'vault-deposit-cancel',
            chainId: core.chainId,
            wagmiConfig,
            queryClient,
            startRun: tools.startTransactionRun,
            analytics: {
              start: matomoEventStart,
              finish: matomoEventSuccess,
              token,
            },
            alsoRefetch: refetchScope,
          },
          () =>
            txFlow<DepositCancelData>({
              refetchScope,
              transaction: {
                kind: 'vault-deposit-cancel',
                label: 'Cancel deposit',
                token,
                amount,
              },
              // built inside the flow, so a failure goes to onFailure
              prepare: async () => ({
                depositQueue: depositQueueGetter({
                  publicClient: core.publicClient,
                  walletClient: core.walletClient as WalletClient,
                  token: token as DepositQueueToken,
                }),
              }),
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
              ...stages,
            }),
        );

        return isSuccess;
      } finally {
        setIsCanceling(false);
      }
    },
    [
      tools,
      queryClient,
      depositQueueGetter,
      onRetry,
      refetchScope,
      matomoEventStart,
      matomoEventSuccess,
    ],
  );

  return { cancel, isCanceling };
};
