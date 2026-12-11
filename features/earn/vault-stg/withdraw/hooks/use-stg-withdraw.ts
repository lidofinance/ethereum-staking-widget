import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { encodeFunctionData, type WalletClient } from 'viem';
import invariant from 'tiny-invariant';

import { applyRoundUpTxParameter } from 'modules/web3';
import {
  runGuardedSubmit,
  useTxSubmitTools,
} from 'shared/transaction-stage-modal';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { TOKENS } from 'consts/tokens';

import type { STGWithdrawFormValidatedValues } from '../types';
import { getSTGRedeemQueueWritableContractWSTETH } from '../../contracts';
import { STG_REFETCH_SCOPE } from '../../consts';
import { getWithdrawalParams } from '../utils';
import {
  STG_WITHDRAW_STEP,
  stgWithdrawModalStages,
} from './stg-withdraw-modal-stages';

export const useSTGWithdraw = (onRetry?: () => void) => {
  const tools = useTxSubmitTools();
  const queryClient = useQueryClient();

  const withdrawSTG = useCallback(
    async ({ amount }: STGWithdrawFormValidatedValues): Promise<boolean> => {
      invariant(tools, 'needs a connected wallet');
      const { txFlow, lidoSDK, wagmiConfig } = tools;
      const { core } = lidoSDK;
      const redeemArgs = [amount] as const;

      // the wstETH the shares are worth, read in prepare
      let assets = 0n;
      const stages = stgWithdrawModalStages({
        dispatch: tools.dispatchTransactionModal,
        chainId: core.chainId,
        retry: onRetry,
        getAssets: () => assets,
      });

      const { isSuccess } = await runGuardedSubmit(
        {
          name: 'stg-withdraw',
          chainId: core.chainId,
          wagmiConfig,
          queryClient,
          startRun: tools.startTransactionRun,
          analytics: {
            start: MATOMO_EARN_EVENTS_TYPES.strategyWithdrawalStart,
            finish: MATOMO_EARN_EVENTS_TYPES.strategyWithdrawalFinish,
            token: TOKENS.streth,
          },
          alsoRefetch: STG_REFETCH_SCOPE,
        },
        () =>
          txFlow({
            refetchScope: STG_REFETCH_SCOPE,
            transaction: {
              kind: 'stg-withdraw',
              label: 'Withdrawal request',
              token: TOKENS.streth,
              amount,
            },
            prepare: async () => {
              const params = await getWithdrawalParams({
                shares: amount,
                publicClient: core.publicClient,
              });
              assets = params.assets;
              return getSTGRedeemQueueWritableContractWSTETH(
                core.publicClient,
                core.walletClient as WalletClient,
              );
            },
            callsFn: async ({ data: redeemQueue }) => [
              {
                stepId: STG_WITHDRAW_STEP,
                to: redeemQueue.address,
                data: encodeFunctionData({
                  abi: redeemQueue.abi,
                  functionName: 'redeem',
                  args: redeemArgs,
                }),
              },
            ],
            sendStep: (_step, txStagesCallback, { data: redeemQueue }) =>
              core.performTransaction({
                getGasLimit: async (opts) =>
                  applyRoundUpTxParameter(
                    await redeemQueue.estimateGas.redeem(redeemArgs, opts),
                  ),
                sendTransaction: (opts) =>
                  redeemQueue.write.redeem(redeemArgs, opts),
                callback: txStagesCallback,
              }),
            ...stages,
          }),
      );

      // an aborted or failed flow keeps the form filled
      return isSuccess;
    },
    [tools, queryClient, onRetry],
  );

  return { withdrawSTG };
};
