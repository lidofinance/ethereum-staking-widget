import invariant from 'tiny-invariant';
import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { encodeFunctionData, type WalletClient } from 'viem';

import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { TOKENS } from 'consts/tokens';
import {
  runGuardedSubmit,
  useTxSubmitTools,
} from 'shared/transaction-stage-modal';

import { withFallback } from 'utils/with-fallback';
import { warnError } from 'utils/warn-error';

import { getDVVaultWritableContract } from '../../contracts';
import { DVV_REFETCH_SCOPE } from '../../consts';
import {
  DVV_WITHDRAW_STEP,
  dvvWithdrawModalStages,
  dvvWithdrawSuccessContent,
} from './dvv-withdraw-modal-stages';

type DVVWithdrawArgs = { amount: bigint };

export const useDVVWithdraw = (onRetry?: () => void) => {
  const tools = useTxSubmitTools();
  const queryClient = useQueryClient();

  const withdrawDVV = useCallback(
    async ({ amount }: DVVWithdrawArgs): Promise<boolean> => {
      invariant(tools, 'needs a connected wallet');
      const { account: address, txFlow, lidoSDK, wagmiConfig } = tools;
      const { core, wstETH } = lidoSDK;
      // Build inside the flow steps, so a failure goes to onFailure
      const getVault = () =>
        getDVVaultWritableContract(
          core.publicClient,
          core.walletClient as WalletClient,
        );
      // shares, receiver, owner
      const withdrawArgs = [amount, address, address] as const;

      // the balance the success stage shows, read once the withdraw landed
      let newBalance: bigint | undefined;
      const stages = dvvWithdrawModalStages({
        dispatch: tools.dispatchTransactionModal,
        chainId: core.chainId,
        amount,
        retry: onRetry,
        success: () => dvvWithdrawSuccessContent(newBalance),
      });

      const { isSuccess } = await runGuardedSubmit(
        {
          name: 'dvv-withdraw',
          chainId: core.chainId,
          wagmiConfig,
          queryClient,
          startRun: tools.startTransactionRun,
          analytics: {
            start: MATOMO_EARN_EVENTS_TYPES.dvvWithdrawStart,
            finish: MATOMO_EARN_EVENTS_TYPES.dvvWithdrawFinish,
            token: TOKENS.dvsteth,
          },
          alsoRefetch: DVV_REFETCH_SCOPE,
        },
        () =>
          txFlow({
            refetchScope: DVV_REFETCH_SCOPE,
            transaction: {
              kind: 'dvv-withdraw',
              label: 'Withdraw',
              token: TOKENS.dvsteth,
              amount,
            },
            callsFn: async () => {
              const vault = getVault();
              return [
                {
                  stepId: DVV_WITHDRAW_STEP,
                  to: vault.address,
                  data: encodeFunctionData({
                    abi: vault.abi,
                    functionName: 'redeem',
                    args: withdrawArgs,
                  }),
                },
              ];
            },
            sendStep: async (_step, txStagesCallback) => {
              const vault = getVault();
              await core.performTransaction({
                getGasLimit: (opts) =>
                  vault.estimateGas.redeem(withdrawArgs, opts),
                sendTransaction: (opts) =>
                  vault.write.redeem(withdrawArgs, opts),
                callback: txStagesCallback,
              });
            },
            ...stages,
            onSuccess: async (props) => {
              // a failed read must not fail a settled tx: the modal drops the balance
              newBalance = await withFallback(
                wstETH.balance(address),
                undefined,
                {
                  onError: warnError(
                    '[useDVVWithdraw] post-withdraw balance read failed',
                  ),
                },
              );
              return stages.onSuccess?.(props);
            },
          }),
      );

      // withdrawn (or proposed to a multisig): the form resets
      return isSuccess;
    },
    [tools, queryClient, onRetry],
  );

  return { withdrawDVV };
};
