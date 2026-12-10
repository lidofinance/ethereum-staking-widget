import { useCallback, useState } from 'react';
import invariant from 'tiny-invariant';
import { encodeFunctionData, type Address } from 'viem';

import {
  applyRoundUpTxParameter,
  useDappStatus,
  useLidoSDK,
  useTxFlow,
} from 'modules/web3';
import { MATOMO_EVENT_TYPE } from 'consts/matomo';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { TxModalStages } from '../types/tx-modal-stages';
import { AsyncRedeemQueueWritableContract } from '../types/contracts';
import type { TxRetryHandler } from 'shared/transaction-stage-modal';

const STEP = { claim: 'claim' } as const;

type WithdrawClaimData = {
  claimArgs: readonly [Address, readonly number[]];
};

type WithdrawClaimArgs = {
  amount: bigint;
  timestamp: number;
};

type UseWithdrawClaimArgs<WithdrawToken extends string> = {
  redeemQueue: AsyncRedeemQueueWritableContract;
  token: WithdrawToken;
  txModalStages: TxModalStages;
  refetchTokenBalance: (token: WithdrawToken) => unknown;
  onRetry?: TxRetryHandler;
  matomoEventStart?: MATOMO_EVENT_TYPE;
  matomoEventSuccess?: MATOMO_EVENT_TYPE;
};

export const useWithdrawClaim = <WithdrawToken extends string>({
  redeemQueue,
  token,
  txModalStages,
  onRetry,
  refetchTokenBalance,
  matomoEventStart,
  matomoEventSuccess,
}: UseWithdrawClaimArgs<WithdrawToken>) => {
  const { core } = useLidoSDK();
  const { address } = useDappStatus();
  const txFlow = useTxFlow();

  const [isClaiming, setIsClaiming] = useState(false);

  const withdrawClaim = useCallback(
    async ({ amount, timestamp }: WithdrawClaimArgs) => {
      if (matomoEventStart) trackMatomoEvent(matomoEventStart);

      try {
        setIsClaiming(true);

        const { isSuccess } = await txFlow<WithdrawClaimData>({
          prepare: async () => {
            invariant(address, 'No address provided');
            return { claimArgs: [address, [timestamp]] };
          },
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
          onSign: () => {
            txModalStages.sign(amount);
          },
          onReceipt: ({ txHashOrCallId, isAA }) => {
            txModalStages.pending(amount, txHashOrCallId, isAA);
          },
          onSuccess: async ({ txHash }) => {
            txModalStages.success(amount, txHash);
            await refetchTokenBalance(token);
            if (matomoEventSuccess) trackMatomoEvent(matomoEventSuccess);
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
      core,
      matomoEventStart,
      matomoEventSuccess,
      onRetry,
      redeemQueue.abi,
      redeemQueue.address,
      redeemQueue.estimateGas,
      redeemQueue.write,
      refetchTokenBalance,
      token,
      txFlow,
      txModalStages,
    ],
  );

  return { withdrawClaim, isClaiming };
};
