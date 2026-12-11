import { useCallback, useState } from 'react';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { encodeFunctionData, type WalletClient } from 'viem';
import invariant from 'tiny-invariant';

import { applyRoundUpTxParameter } from 'modules/web3';
import {
  runGuardedSubmit,
  useTxSubmitTools,
  type TxSubmitTools,
} from 'shared/transaction-stage-modal';
import {
  MATOMO_EARN_EVENTS_TYPES,
  type MATOMO_EVENT_TYPE,
} from 'consts/matomo';
import { TOKENS } from 'consts/tokens';

import { getSTGRedeemQueueWritableContractWSTETH } from '../../contracts';
import { STG_REFETCH_SCOPE } from '../../consts';
import {
  STG_WITHDRAW_CLAIM_STEP,
  stgWithdrawClaimModalStages,
} from './stg-withdraw-claim-modal-stages';

type ClaimRequestsArgs = {
  tools: TxSubmitTools;
  queryClient: QueryClient;
  /** the wstETH the requests give */
  amount: bigint;
  /** the requests to claim, by their timestamps */
  timestamps: readonly number[];
  event: MATOMO_EVENT_TYPE;
  retry?: () => void;
};

/** one claim tx of the ready withdrawal requests */
export const claimSTGWithdrawRequests = async ({
  tools,
  queryClient,
  amount,
  timestamps,
  event,
  retry,
}: ClaimRequestsArgs): Promise<boolean> => {
  const { account, txFlow, lidoSDK, wagmiConfig } = tools;
  const { core } = lidoSDK;
  const claimArgs = [account, timestamps] as const;
  const stages = stgWithdrawClaimModalStages({
    dispatch: tools.dispatchTransactionModal,
    chainId: core.chainId,
    amount,
    retry,
  });

  const { isSuccess } = await runGuardedSubmit(
    {
      name: 'stg-withdraw-claim',
      chainId: core.chainId,
      wagmiConfig,
      queryClient,
      startRun: tools.startTransactionRun,
      analytics: { finish: event, token: TOKENS.wsteth },
      alsoRefetch: STG_REFETCH_SCOPE,
    },
    () =>
      txFlow({
        refetchScope: STG_REFETCH_SCOPE,
        transaction: {
          kind: 'stg-withdraw-claim',
          label: 'Claim',
          token: TOKENS.wsteth,
          amount,
        },
        prepare: async () =>
          getSTGRedeemQueueWritableContractWSTETH(
            core.publicClient,
            core.walletClient as WalletClient,
          ),
        callsFn: async ({ data: redeemQueue }) => [
          {
            stepId: STG_WITHDRAW_CLAIM_STEP,
            to: redeemQueue.address,
            data: encodeFunctionData({
              abi: redeemQueue.abi,
              functionName: 'claim',
              args: claimArgs,
            }),
          },
        ],
        sendStep: (_step, txStagesCallback, { data: redeemQueue }) =>
          core.performTransaction({
            getGasLimit: async (opts) =>
              applyRoundUpTxParameter(
                await redeemQueue.estimateGas.claim(claimArgs, opts),
              ),
            sendTransaction: (opts) => redeemQueue.write.claim(claimArgs, opts),
            callback: txStagesCallback,
          }),
        ...stages,
      }),
  );
  return isSuccess;
};

type STGWithdrawClaimArgs = {
  /** the wstETH the request gives */
  amount: bigint;
  timestamp: number;
};

export const useSTGWithdrawClaim = (onRetry?: () => void) => {
  const tools = useTxSubmitTools();
  const queryClient = useQueryClient();
  const [isClaiming, setIsClaiming] = useState(false);

  const withdrawClaim = useCallback(
    async ({ amount, timestamp }: STGWithdrawClaimArgs): Promise<boolean> => {
      invariant(tools, 'needs a connected wallet');
      setIsClaiming(true);
      try {
        return await claimSTGWithdrawRequests({
          tools,
          queryClient,
          amount,
          timestamps: [timestamp],
          event: MATOMO_EARN_EVENTS_TYPES.strategyWithdrawalClaim,
          retry: onRetry,
        });
      } finally {
        setIsClaiming(false);
      }
    },
    [tools, queryClient, onRetry],
  );

  return { withdrawClaim, isClaiming };
};
