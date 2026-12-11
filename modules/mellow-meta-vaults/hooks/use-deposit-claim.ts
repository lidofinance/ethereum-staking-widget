import { useCallback, useState } from 'react';
import { encodeFunctionData, type Address } from 'viem';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import { MATOMO_EVENT_TYPE } from 'consts/matomo';
import {
  runGuardedSubmit,
  useTxSubmitTools,
} from 'shared/transaction-stage-modal';

import { VaultWritableContract } from '../types/contracts';
import { claimModalStages } from './request-modal-stages';

const STEP = { claim: 'claim' } as const;

type DepositClaimData = {
  claimArgs: readonly [Address];
};

type UseDepositClaimArgs = {
  vault: VaultWritableContract;
  // the vault's share token, by its key
  willReceiveToken: string;
  onRetry?: () => void;
  matomoEventStart?: MATOMO_EVENT_TYPE;
  matomoEventSuccess?: MATOMO_EVENT_TYPE;
  // the vault's reads: refetched after every submit, see getVaultRefetchScope
  refetchScope: readonly QueryKey[];
};

export const useDepositClaim = ({
  vault,
  willReceiveToken,
  onRetry,
  matomoEventStart,
  matomoEventSuccess,
  refetchScope,
}: UseDepositClaimArgs) => {
  const tools = useTxSubmitTools();
  const queryClient = useQueryClient();

  const [isClaiming, setIsClaiming] = useState(false);

  const claim = useCallback(
    async (amount: bigint) => {
      invariant(tools, 'needs a connected wallet');
      const { account, txFlow, lidoSDK, wagmiConfig } = tools;
      const { core } = lidoSDK;

      const stages = claimModalStages<DepositClaimData>({
        dispatch: tools.dispatchTransactionModal,
        chainId: core.chainId,
        retry: onRetry,
        stepId: STEP.claim,
        amount,
        token: willReceiveToken,
      });

      try {
        setIsClaiming(true);
        const { isSuccess } = await runGuardedSubmit(
          {
            name: 'vault-deposit-claim',
            chainId: core.chainId,
            wagmiConfig,
            queryClient,
            startRun: tools.startTransactionRun,
            analytics: {
              start: matomoEventStart,
              finish: matomoEventSuccess,
              token: willReceiveToken,
            },
            alsoRefetch: refetchScope,
          },
          () =>
            txFlow<DepositClaimData>({
              refetchScope,
              transaction: {
                kind: 'vault-deposit-claim',
                label: 'Claim',
                token: willReceiveToken,
                amount,
              },
              prepare: async () => ({ claimArgs: [account] }),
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
              ...stages,
            }),
        );

        return isSuccess;
      } finally {
        setIsClaiming(false);
      }
    },
    [
      tools,
      queryClient,
      matomoEventStart,
      matomoEventSuccess,
      onRetry,
      refetchScope,
      vault,
      willReceiveToken,
    ],
  );

  return { claim, isClaiming };
};
