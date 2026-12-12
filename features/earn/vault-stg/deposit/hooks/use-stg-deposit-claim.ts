import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { encodeFunctionData, type WalletClient } from 'viem';
import invariant from 'tiny-invariant';

import {
  runGuardedSubmit,
  useTxSubmitTools,
} from 'shared/transaction-stage-modal';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { TOKENS } from 'consts/tokens';

import { getSTGVaultWritableContract } from '../../contracts';
import { STG_REFETCH_SCOPE } from '../../consts';
import {
  STG_DEPOSIT_CLAIM_STEP,
  stgDepositClaimModalStages,
} from './stg-deposit-claim-modal-stages';

export const useSTGDepositClaim = (onRetry?: () => void) => {
  const tools = useTxSubmitTools();
  const queryClient = useQueryClient();
  const [isClaiming, setIsClaiming] = useState(false);

  const claim = useCallback(
    async (amount: bigint): Promise<boolean> => {
      invariant(tools, 'needs a connected wallet');
      const { account, txFlow, lidoSDK, wagmiConfig } = tools;
      const { core } = lidoSDK;
      const claimArgs = [account] as const;
      const stages = stgDepositClaimModalStages({
        dispatch: tools.dispatchTransactionModal,
        chainId: core.chainId,
        amount,
        retry: onRetry,
      });

      setIsClaiming(true);
      try {
        const { isSuccess } = await runGuardedSubmit(
          {
            name: 'stg-deposit-claim',
            chainId: core.chainId,
            wagmiConfig,
            queryClient,
            startRun: tools.startTransactionRun,
            analytics: {
              finish: MATOMO_EARN_EVENTS_TYPES.strategyDepositClaim,
              token: TOKENS.streth,
            },
            alsoRefetch: STG_REFETCH_SCOPE,
          },
          () =>
            txFlow({
              refetchScope: STG_REFETCH_SCOPE,
              transaction: {
                kind: 'stg-deposit-claim',
                label: 'Claim',
                token: TOKENS.streth,
                amount,
              },
              prepare: async () =>
                getSTGVaultWritableContract(
                  core.publicClient,
                  core.walletClient as WalletClient,
                ),
              callsFn: async ({ data: vault }) => [
                {
                  stepId: STG_DEPOSIT_CLAIM_STEP,
                  to: vault.address,
                  data: encodeFunctionData({
                    abi: vault.abi,
                    functionName: 'claimShares',
                    args: claimArgs,
                  }),
                },
              ],
              sendStep: (_step, txStagesCallback, { data: vault }) =>
                core.performTransaction({
                  getGasLimit: (opts) =>
                    vault.estimateGas.claimShares(claimArgs, opts),
                  sendTransaction: (opts) =>
                    vault.write.claimShares(claimArgs, opts),
                  callback: txStagesCallback,
                }),
              ...stages,
            }),
        );
        return isSuccess;
      } finally {
        setIsClaiming(false);
      }
    },
    [tools, queryClient, onRetry],
  );

  return { claim, isClaiming };
};
