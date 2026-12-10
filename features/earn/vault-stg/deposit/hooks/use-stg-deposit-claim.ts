/* eslint-disable @typescript-eslint/no-deprecated -- legacy txFlow API, pending migration to prepare/callsFn/sendStep */
import { useCallback, useState } from 'react';
import { encodeFunctionData, WalletClient } from 'viem';
import { useQueryClient } from '@tanstack/react-query';
import invariant from 'tiny-invariant';
import { useDappStatus, useLidoSDK, useTxFlow } from 'modules/web3';
import { ETH_VAULT_QUERY_SCOPE } from 'features/earn/vault-eth/consts';
import { getSTGVaultWritableContract } from '../../contracts';
import { useTxModalStagesSTGDepositClaim } from './use-stg-deposit-claim-tx-modal';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { STG_QUERY_SCOPE } from '../../consts';
import type { TxRetryHandler } from 'shared/transaction-stage-modal';

export const useSTGDepositClaim = (onRetry?: TxRetryHandler) => {
  const { address } = useDappStatus();
  const { core } = useLidoSDK();
  const queryClient = useQueryClient();
  const { txModalStages } = useTxModalStagesSTGDepositClaim();
  const txFlow = useTxFlow();

  const [isClaiming, setIsClaiming] = useState(false);

  const claim = useCallback(
    async (amount: bigint) => {
      invariant(address, 'Address is not available');

      const vault = getSTGVaultWritableContract(
        core.publicClient,
        core.walletClient as WalletClient,
      );

      const claimArgs = [address] as const;

      try {
        setIsClaiming(true);
        await txFlow({
          callsFn: async () => [
            {
              to: vault.address,
              data: encodeFunctionData({
                abi: vault.abi,
                functionName: 'claimShares',
                args: claimArgs,
              }),
            },
          ],
          sendTransaction: async (txStagesCallback) => {
            await core.performTransaction({
              getGasLimit: async (opts) =>
                await vault.estimateGas.claimShares(claimArgs, {
                  ...opts,
                }),
              sendTransaction: (opts) => {
                return vault.write.claimShares(claimArgs, {
                  ...opts,
                });
              },
              callback: txStagesCallback,
            });
          },
          onSign: () => {
            txModalStages.sign(amount);
          },
          onReceipt: async ({ txHashOrCallId, isAA }) => {
            txModalStages.pending(amount, txHashOrCallId, isAA);
          },
          onSuccess: async ({ txHash }) => {
            txModalStages.success(amount, txHash);
            trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.strategyDepositClaim);
            const options = { cancelRefetch: true, throwOnError: false };
            await Promise.all([
              queryClient.refetchQueries(
                { queryKey: [STG_QUERY_SCOPE] },
                options,
              ),
              queryClient.refetchQueries(
                { queryKey: [ETH_VAULT_QUERY_SCOPE] },
                options,
              ),
            ]);
          },
        });

        return true;
      } catch (error) {
        console.error(error);
        txModalStages.failed(error, onRetry);
        return false;
      } finally {
        setIsClaiming(false);
      }
    },
    [address, core, onRetry, queryClient, txFlow, txModalStages],
  );

  return { claim, isClaiming };
};
