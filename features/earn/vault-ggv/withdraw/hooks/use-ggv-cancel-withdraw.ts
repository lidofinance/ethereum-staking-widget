import invariant from 'tiny-invariant';
import { useCallback, useState } from 'react';
import { encodeFunctionData, type WalletClient } from 'viem';
import { useQueryClient } from '@tanstack/react-query';

import {
  runGuardedSubmit,
  useTxSubmitTools,
} from 'shared/transaction-stage-modal';

import { getGGVQueueWritableContract } from '../../contracts';
import { useGGVPosition } from '../../hooks/use-ggv-position';
import {
  GGV_CANCEL_STEP,
  ggvCancelModalStages,
  ggvCancelSuccessContent,
} from './ggv-withdraw-cancel-modal-stages';
import { GGV_REFETCH_SCOPE } from '../../consts';

import type { GGVWithdrawalRequest } from '../types';

export const useGGVCancelWithdraw = () => {
  const [isLoading, setIsLoading] = useState(false);
  const tools = useTxSubmitTools();
  const queryClient = useQueryClient();
  const { refetch: refetchPosition } = useGGVPosition();

  const cancelGGVWithdraw = useCallback(
    async (request: GGVWithdrawalRequest) => {
      invariant(tools, 'needs a connected wallet');
      const { txFlow, lidoSDK, wagmiConfig } = tools;
      const { core } = lidoSDK;
      const { amountOfAssets } = request.metadata;
      const cancelArgs = [{ ...request.metadata }] as const;
      // Build inside the flow steps, so a failure goes to onFailure
      const getQueue = () =>
        getGGVQueueWritableContract(
          core.publicClient,
          core.walletClient as WalletClient,
        );

      // the GG balance after the cancel, read once it landed
      let newBalance: bigint | undefined;
      const stages = ggvCancelModalStages({
        dispatch: tools.dispatchTransactionModal,
        chainId: core.chainId,
        amount: amountOfAssets,
        success: () => ggvCancelSuccessContent(newBalance),
      });

      setIsLoading(true);
      try {
        const { isSuccess } = await runGuardedSubmit(
          {
            name: 'ggv-withdraw-cancel',
            chainId: core.chainId,
            wagmiConfig,
            queryClient,
            startRun: tools.startTransactionRun,
            analytics: {},
            alsoRefetch: GGV_REFETCH_SCOPE,
          },
          () =>
            txFlow({
              refetchScope: GGV_REFETCH_SCOPE,
              transaction: {
                kind: 'ggv-withdraw-cancel',
                label: 'Cancel withdrawal',
              },
              callsFn: async () => {
                const queue = getQueue();
                return [
                  {
                    stepId: GGV_CANCEL_STEP,
                    to: queue.address,
                    data: encodeFunctionData({
                      abi: queue.abi,
                      functionName: 'cancelOnChainWithdraw',
                      args: cancelArgs,
                    }),
                  },
                ];
              },
              sendStep: async (_step, txStagesCallback) => {
                const queue = getQueue();
                await core.performTransaction({
                  getGasLimit: (opts) =>
                    queue.estimateGas.cancelOnChainWithdraw(cancelArgs, opts),
                  sendTransaction: (opts) =>
                    queue.write.cancelOnChainWithdraw(cancelArgs, opts),
                  callback: txStagesCallback,
                });
              },
              ...stages,
              onSuccess: async (props) => {
                const { data } = await refetchPosition({
                  cancelRefetch: true,
                  throwOnError: false,
                });
                newBalance = data?.sharesBalance;
                return stages.onSuccess?.(props);
              },
            }),
        );
        return isSuccess;
      } finally {
        setIsLoading(false);
      }
    },
    [tools, queryClient, refetchPosition],
  );

  return { cancelGGVWithdraw, isLoading };
};
