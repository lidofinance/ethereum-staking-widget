import { useCallback, useMemo, useState } from 'react';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import invariant from 'tiny-invariant';
import { encodeFunctionData, type Address } from 'viem';

import { applyRoundUpTxParameter } from 'modules/web3';
import {
  runGuardedSubmit,
  useTxSubmitTools,
} from 'shared/transaction-stage-modal';
import { MATOMO_EVENT_TYPE } from 'consts/matomo';
import { AsyncRedeemQueueWritableContract } from '../types/contracts';
import { WithdrawRequestData } from '../types/withdraw-request-data';
import { claimModalStages } from './request-modal-stages';

const STEP = { claim: 'claim' } as const;

type WithdrawClaimAllData = {
  claimArgs: readonly [Address, readonly number[]];
};

type UseWithdrawClaimAllArgs = {
  redeemQueue: AsyncRedeemQueueWritableContract;
  // the token the claim pays out, by its key
  token: string;
  claimableRequests: WithdrawRequestData[];
  onRetry?: () => void;
  matomoEventStart?: MATOMO_EVENT_TYPE;
  matomoEventSuccess?: MATOMO_EVENT_TYPE;
  // the vault's reads: refetched after every submit, see getVaultRefetchScope
  refetchScope: readonly QueryKey[];
};

export const useWithdrawClaimAll = ({
  redeemQueue,
  token,
  claimableRequests,
  onRetry,
  matomoEventStart,
  matomoEventSuccess,
  refetchScope,
}: UseWithdrawClaimAllArgs) => {
  const tools = useTxSubmitTools();
  const queryClient = useQueryClient();

  const [isClaiming, setIsClaiming] = useState(false);

  const totalClaimableAmount = useMemo(
    () => claimableRequests.reduce((acc, request) => acc + request.assets, 0n),
    [claimableRequests],
  );

  const timestamps = useMemo(
    () => claimableRequests.map((request) => Number(request.timestamp)),
    [claimableRequests],
  );

  const withdrawClaimAll = useCallback(async () => {
    invariant(tools, 'needs a connected wallet');
    const { account, txFlow, lidoSDK, wagmiConfig } = tools;
    const { core } = lidoSDK;

    const stages = claimModalStages<WithdrawClaimAllData>({
      dispatch: tools.dispatchTransactionModal,
      chainId: core.chainId,
      retry: onRetry,
      stepId: STEP.claim,
      amount: totalClaimableAmount,
      token,
    });

    try {
      setIsClaiming(true);
      const { isSuccess } = await runGuardedSubmit(
        {
          name: 'vault-withdraw-claim-all',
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
          txFlow<WithdrawClaimAllData>({
            refetchScope,
            transaction: {
              kind: 'vault-withdraw-claim',
              label: 'Claim',
              token,
              amount: totalClaimableAmount,
            },
            prepare: async () => ({ claimArgs: [account, timestamps] }),
            callsFn: async ({ data: { claimArgs } }) => [
              {
                stepId: STEP.claim,
                to: redeemQueue.address,
                data: encodeFunctionData({
                  abi: redeemQueue.abi,
                  functionName: 'claim',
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
                getGasLimit: async (opts) =>
                  applyRoundUpTxParameter(
                    await redeemQueue.estimateGas.claim(claimArgs, opts),
                  ),
                sendTransaction: (opts) =>
                  redeemQueue.write.claim(claimArgs, opts),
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
  }, [
    tools,
    queryClient,
    matomoEventStart,
    matomoEventSuccess,
    onRetry,
    redeemQueue,
    refetchScope,
    timestamps,
    token,
    totalClaimableAmount,
  ]);

  return { withdrawClaimAll, isClaiming };
};
