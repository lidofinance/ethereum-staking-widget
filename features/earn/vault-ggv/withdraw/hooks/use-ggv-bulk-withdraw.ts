import invariant from 'tiny-invariant';
import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  encodeFunctionData,
  erc20Abi,
  type Address,
  type WalletClient,
} from 'viem';

import { getTokenAddress } from 'config/networks/token-address';
import { TransactionRevertedError } from 'modules/web3';
import {
  runGuardedSubmit,
  useTxSubmitTools,
} from 'shared/transaction-stage-modal';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';

import {
  getGGVAccountantContract,
  getGGVTellerWritableContract,
  getGGVVaultContract,
} from '../../contracts';
import { getGGVAssetsOut, getGGVMinimumAssetsOut } from '../../utils';
import {
  GGV_WITHDRAW_STEP,
  ggvWithdrawModalStages,
  ggvWithdrawSuccessContent,
} from './ggv-bulk-withdraw-modal-stages';
import { GGV_REFETCH_SCOPE } from '../../consts';
import type { GGVWithdrawalFormValidatedValues } from '../types';
import { TOKENS } from 'consts/tokens';

type BulkWithdrawData = {
  willReceive: bigint;
  withdrawArgs: readonly [Address, bigint, bigint, Address];
  // Undefined if the read failed. Then the success modal shows no amount.
  wethBalanceBefore?: bigint;
};

export const useGGVBulkWithdraw = (onRetry?: () => void) => {
  const tools = useTxSubmitTools();
  const queryClient = useQueryClient();

  const withdrawGGV = useCallback(
    async ({ amount }: GGVWithdrawalFormValidatedValues) => {
      invariant(tools, 'needs a connected wallet');
      const { account: address, txFlow, lidoSDK, wagmiConfig } = tools;
      const { core } = lidoSDK;

      // The received amount is not known before the tx. It uses the rate at execution.
      const readWethBalance = (wethAddress: Address, account: Address) =>
        core.publicClient.readContract({
          address: wethAddress,
          abi: erc20Abi,
          functionName: 'balanceOf',
          args: [account],
        });

      // Build inside the flow steps, so a failure goes to onFailure
      const getTeller = () =>
        getGGVTellerWritableContract(
          core.publicClient,
          core.walletClient as WalletClient,
        );

      // the WETH the withdrawal gave, read once it landed
      let received: bigint | undefined;
      const stageArgs = {
        dispatch: tools.dispatchTransactionModal,
        chainId: core.chainId,
        amount,
        success: () => ggvWithdrawSuccessContent(amount, received),
      };
      const stages = ggvWithdrawModalStages<BulkWithdrawData>({
        ...stageArgs,
        retry: onRetry,
      });
      // A revert means the vault state changed, e.g. no WETH left.
      // A retry with the same data fails again, so do not offer it.
      const revertedStages =
        ggvWithdrawModalStages<BulkWithdrawData>(stageArgs);

      const { isSuccess } = await runGuardedSubmit(
        {
          name: 'ggv-withdraw',
          chainId: core.chainId,
          wagmiConfig,
          queryClient,
          startRun: tools.startTransactionRun,
          analytics: {
            start: MATOMO_EARN_EVENTS_TYPES.ggvWithdrawStart,
            finish: MATOMO_EARN_EVENTS_TYPES.ggvWithdrawFinish,
            token: TOKENS.weth,
          },
          alsoRefetch: GGV_REFETCH_SCOPE,
        },
        () =>
          txFlow<BulkWithdrawData>({
            refetchScope: GGV_REFETCH_SCOPE,
            transaction: { kind: 'ggv-withdraw', label: 'Withdraw', amount },
            // Read inside the flow. The flow stops here if the form unmounts.
            prepare: async () => {
              const wethAddress = getTokenAddress(core.chainId, TOKENS.weth);
              invariant(wethAddress, 'WETH address is required');

              // Read a fresh rate. The preview in the form can be old.
              const [rate, shareDecimals, wethBalanceBefore] =
                await Promise.all([
                  getGGVAccountantContract(
                    core.publicClient,
                  ).read.getRateInQuoteSafe([wethAddress]),
                  getGGVVaultContract(core.publicClient).read.decimals(),
                  // Only for the success modal, so a failure must not stop the withdraw
                  readWethBalance(wethAddress, address).catch(() => undefined),
                ]);
              const willReceive = getGGVAssetsOut(amount, rate, shareDecimals);

              return {
                willReceive,
                wethBalanceBefore,
                // Teller burns shares from msg.sender, so no approve is necessary
                withdrawArgs: [
                  wethAddress,
                  amount,
                  getGGVMinimumAssetsOut(willReceive),
                  address,
                ],
              };
            },
            callsFn: async ({ data }) => {
              const teller = getTeller();
              return [
                {
                  stepId: GGV_WITHDRAW_STEP,
                  to: teller.address,
                  data: encodeFunctionData({
                    abi: teller.abi,
                    functionName: 'bulkWithdraw',
                    args: data.withdrawArgs,
                  }),
                },
              ];
            },
            sendStep: async (_step, txStagesCallback, { data }) => {
              const teller = getTeller();
              await core.performTransaction({
                getGasLimit: (opts) =>
                  teller.estimateGas.bulkWithdraw(data.withdrawArgs, opts),
                sendTransaction: (opts) =>
                  teller.write.bulkWithdraw(data.withdrawArgs, opts),
                callback: txStagesCallback,
              });
            },
            ...stages,
            onSuccess: async (props) => {
              const { data } = props.ctx;
              const wethAddress = data.withdrawArgs[0];
              const account = data.withdrawArgs[3];
              const wethBalanceAfter = await readWethBalance(
                wethAddress,
                account,
              ).catch(() => undefined);
              const growth =
                data.wethBalanceBefore != null && wethBalanceAfter != null
                  ? wethBalanceAfter - data.wethBalanceBefore
                  : undefined;
              // A node behind the tx block gives no growth. Then show no amount.
              received = growth != null && growth > 0n ? growth : undefined;
              return stages.onSuccess?.(props);
            },
            onFailure: (props) =>
              props.error instanceof TransactionRevertedError
                ? revertedStages.onFailure?.(props)
                : stages.onFailure?.(props),
          }),
      );

      // Withdrawn or proposed to a multisig: the form resets
      return isSuccess;
    },
    [tools, queryClient, onRetry],
  );

  return { withdrawGGV };
};
