import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { encodeFunctionData, type WalletClient } from 'viem';
import invariant from 'tiny-invariant';

import {
  runGuardedSubmit,
  useTxSubmitTools,
} from 'shared/transaction-stage-modal';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';

import { getSTGDepositQueueWritableContract } from '../../contracts';
import { STG_REFETCH_SCOPE, type STGDepositTokens } from '../../consts';
import {
  STG_DEPOSIT_CANCEL_STEP,
  stgDepositCancelModalStages,
} from './stg-deposit-cancel-modal-stages';

export const useSTGDepositCancel = (onRetry?: () => void) => {
  const tools = useTxSubmitTools();
  const queryClient = useQueryClient();
  const [isCanceling, setIsCanceling] = useState(false);

  const cancel = useCallback(
    async (amount: bigint, token: STGDepositTokens): Promise<boolean> => {
      invariant(tools, 'needs a connected wallet');
      const { txFlow, lidoSDK, wagmiConfig } = tools;
      const { core } = lidoSDK;
      const stages = stgDepositCancelModalStages({
        dispatch: tools.dispatchTransactionModal,
        chainId: core.chainId,
        amount,
        token,
        retry: onRetry,
      });

      setIsCanceling(true);
      try {
        const { isSuccess } = await runGuardedSubmit(
          {
            name: 'stg-deposit-cancel',
            chainId: core.chainId,
            wagmiConfig,
            queryClient,
            startRun: tools.startTransactionRun,
            analytics: {
              finish: MATOMO_EARN_EVENTS_TYPES.strategyDepositCancel,
              token,
            },
            alsoRefetch: STG_REFETCH_SCOPE,
          },
          () =>
            txFlow({
              refetchScope: STG_REFETCH_SCOPE,
              transaction: {
                kind: 'stg-deposit-cancel',
                label: 'Cancel deposit',
                // the deposit tokens are symbols, the record keeps the key
                token: token.toLowerCase(),
                amount,
              },
              prepare: async () =>
                getSTGDepositQueueWritableContract({
                  publicClient: core.publicClient,
                  walletClient: core.walletClient as WalletClient,
                  token,
                }),
              callsFn: async ({ data: depositQueue }) => [
                {
                  stepId: STG_DEPOSIT_CANCEL_STEP,
                  to: depositQueue.address,
                  data: encodeFunctionData({
                    abi: depositQueue.abi,
                    functionName: 'cancelDepositRequest',
                  }),
                },
              ],
              sendStep: (_step, txStagesCallback, { data: depositQueue }) =>
                core.performTransaction({
                  getGasLimit: (opts) =>
                    depositQueue.estimateGas.cancelDepositRequest(opts),
                  sendTransaction: (opts) =>
                    depositQueue.write.cancelDepositRequest(opts),
                  callback: txStagesCallback,
                }),
              ...stages,
            }),
        );
        return isSuccess;
      } finally {
        setIsCanceling(false);
      }
    },
    [tools, queryClient, onRetry],
  );

  return { cancel, isCanceling };
};
