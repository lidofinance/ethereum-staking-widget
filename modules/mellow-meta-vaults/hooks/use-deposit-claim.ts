import { useCallback, useState } from 'react';
import { encodeFunctionData, type Address } from 'viem';
import { useQueryClient } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import { useDappStatus, useLidoSDK, useTxFlow } from 'modules/web3';
import { MATOMO_EVENT_TYPE } from 'consts/matomo';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { VaultWritableContract } from '../types/contracts';
import { TxModalStages } from '../types/tx-modal-stages';
import { MELLOW_VAULTS_QUERY_SCOPE } from '../consts';
import type { TxRetryHandler } from 'shared/transaction-stage-modal';

const STEP = { claim: 'claim' } as const;

type DepositClaimData = {
  claimArgs: readonly [Address];
};

type UseDepositClaimArgs = {
  vault: VaultWritableContract;
  txModalStages: TxModalStages;
  onRetry?: TxRetryHandler;
  matomoEventStart?: MATOMO_EVENT_TYPE;
  matomoEventSuccess?: MATOMO_EVENT_TYPE;
  additionalQueryScopes?: string[];
};

export const useDepositClaim = ({
  vault,
  txModalStages,
  onRetry,
  matomoEventStart,
  matomoEventSuccess,
  additionalQueryScopes,
}: UseDepositClaimArgs) => {
  const { address } = useDappStatus();
  const { core } = useLidoSDK();
  const queryClient = useQueryClient();
  const txFlow = useTxFlow();

  const [isClaiming, setIsClaiming] = useState(false);

  const claim = useCallback(
    async (amount: bigint) => {
      if (matomoEventStart) trackMatomoEvent(matomoEventStart);

      try {
        setIsClaiming(true);
        const { isSuccess } = await txFlow<DepositClaimData>({
          prepare: async () => {
            invariant(address, 'Address is not available');
            return { claimArgs: [address] };
          },
          callsFn: async ({ data: { claimArgs } }) => [
            {
              stepId: STEP.claim,
              to: vault.address,
              data: encodeFunctionData({
                abi: vault.abi,
                functionName: 'claimShares',
                args: claimArgs,
              }),
            },
          ],
          sendStep: async (
            _step,
            txStagesCallback,
            { data: { claimArgs } },
          ) => {
            await core.performTransaction({
              getGasLimit: (opts) =>
                vault.estimateGas.claimShares(claimArgs, opts),
              sendTransaction: (opts) =>
                vault.write.claimShares(claimArgs, opts),
              callback: txStagesCallback,
            });
          },
          onSign: () => {
            txModalStages.sign(amount);
          },
          onReceipt: ({ txHashOrCallId, isAA }) => {
            txModalStages.pending(amount, txHashOrCallId, isAA);
          },
          onSuccess: async ({ txHash }) => {
            txModalStages.success(amount, txHash);
            if (matomoEventSuccess) trackMatomoEvent(matomoEventSuccess);
            const scopesToRefetch = [
              MELLOW_VAULTS_QUERY_SCOPE,
              ...(additionalQueryScopes ?? []),
            ];
            await Promise.all(
              scopesToRefetch.map((scope) =>
                queryClient.refetchQueries(
                  { queryKey: [scope] },
                  { cancelRefetch: true, throwOnError: false },
                ),
              ),
            );
          },
          onFailure: ({ error }) => {
            console.error(error);
            txModalStages.failed(error, onRetry);
          },
        });

        return isSuccess;
      } finally {
        setIsClaiming(false);
      }
    },
    [
      address,
      additionalQueryScopes,
      core,
      matomoEventStart,
      matomoEventSuccess,
      onRetry,
      queryClient,
      txFlow,
      txModalStages,
      vault.abi,
      vault.address,
      vault.estimateGas,
      vault.write,
    ],
  );

  return { claim, isClaiming };
};
