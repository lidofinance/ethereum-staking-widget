import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import invariant from 'tiny-invariant';
import { TransactionCallbackStage } from '@lidofinance/lido-ethereum-sdk/core';
import { WalletClient } from 'viem';

import {
  applyRoundUpTxParameter,
  useLidoSDK,
  useMainnetOnlyWagmi,
  type TxFlowContext,
} from 'modules/web3';
import { getVaultRefetchScope } from 'modules/mellow-meta-vaults';
import {
  runGuardedSubmit,
  useTxSubmitTools,
} from 'shared/transaction-stage-modal';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { TOKENS, TOKEN_SYMBOLS } from 'consts/tokens';
import { getErrorMessage, ErrorMessage } from 'utils';
import type { AsyncRedeemQueueWritableContract } from 'modules/mellow-meta-vaults/types/contracts';
import { getRedeemQueueWritableContract } from '../../contracts';
import {
  getClaimStepId,
  getUsdVaultWithdrawClaimCalls,
  type TokenClaim,
  type UsdVaultWithdrawClaimAmount,
} from '../claim-all-utils';
import { groupUsdWithdrawRequestsByToken } from '../utils';
import { USD_VAULT_QUERY_SCOPE } from '../../consts';
import { claimAllModalStages } from './claim-all-modal-stages';
import { useUsdVaultWithdrawRequests } from './use-withdraw-requests';

// One payout token's claim: what to show, which queue to call, which requests
// to settle. Needs the whole contract, not ClaimCallOperation's `Pick`, since
// sending a claim uses `estimateGas` and `write` too.
type ClaimOperation = UsdVaultWithdrawClaimAmount & {
  redeemQueue: AsyncRedeemQueueWritableContract;
  timestamps: number[];
};

export const useUsdVaultWithdrawClaimAll = () => {
  const { core } = useLidoSDK();
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  invariant(publicClientMainnet, 'Public client is not available');

  const tools = useTxSubmitTools();
  const queryClient = useQueryClient();
  const { data } = useUsdVaultWithdrawRequests();
  const [isClaiming, setIsClaiming] = useState(false);

  const requestsGroups = useMemo(
    () => groupUsdWithdrawRequestsByToken(data.claimableRequests),
    [data.claimableRequests],
  );

  const redeemQueues = useMemo(
    () => ({
      [TOKENS.usdc]: getRedeemQueueWritableContract({
        publicClient: publicClientMainnet,
        walletClient: core.walletClient as WalletClient,
        token: TOKENS.usdc,
      }),
      [TOKENS.usdt]: getRedeemQueueWritableContract({
        publicClient: publicClientMainnet,
        walletClient: core.walletClient as WalletClient,
        token: TOKENS.usdt,
      }),
    }),
    [core.walletClient, publicClientMainnet],
  );

  // One claim per token: each has its own queue contract, so a wallet that
  // cannot batch sends one transaction per token.
  const claimOperations: ClaimOperation[] = useMemo(
    () =>
      [TOKENS.usdc, TOKENS.usdt]
        .map((token) => ({
          token: TOKEN_SYMBOLS[token],
          amount: requestsGroups[token].reduce(
            (sum, request) => sum + request.assets,
            0n,
          ),
          redeemQueue: redeemQueues[token],
          timestamps: requestsGroups[token].map(({ timestamp }) =>
            Number(timestamp),
          ),
        }))
        .filter(({ timestamps }) => timestamps.length > 0),
    [requestsGroups, redeemQueues],
  );

  const withdrawClaimAll = useCallback(async () => {
    invariant(tools, 'needs a connected wallet');
    invariant(claimOperations.length > 0, 'No requests to claim');
    const { account: address, txFlow, wagmiConfig } = tools;
    const stages = claimAllModalStages({
      dispatch: tools.dispatchTransactionModal,
      chainId: core.chainId,
    });
    const refetchScope = getVaultRefetchScope(USD_VAULT_QUERY_SCOPE);

    setIsClaiming(true);

    const claims: TokenClaim[] = claimOperations.map(({ token, amount }) => ({
      token,
      amount,
      status: 'not-started',
    }));

    // Which token a step claims. A batch reports as its last step, but covers
    // every token, see activeClaims.
    const claimIndex = (stepId?: string) =>
      claimOperations.findIndex(
        ({ token }) => getClaimStepId(token) === stepId,
      );

    // What the wallet is working on right now: every token in a batch, the
    // token of the reporting step otherwise. Nothing when the flow failed
    // before its first step.
    const activeClaims = ({ isAA, stepId }: TxFlowContext<unknown>) => {
      if (isAA) return claims;
      const index = claimIndex(stepId);
      return index < 0 ? [] : [claims[index]];
    };

    let callId: string | undefined;

    // Only sequential claims have a "transaction N of M" to report.
    const stepLabel = ({ isAA, stepId }: TxFlowContext<unknown>) =>
      !isAA && claims.length > 1
        ? `Transaction ${claimIndex(stepId) + 1} of ${claims.length}`
        : undefined;

    // The final word on the run: everything learned along the way, shown at
    // once.
    const reportResult = (errorText?: string) => {
      const isAllClaimed = claims.every(({ status }) => status === 'claimed');
      stages.result(claims, {
        callId,
        error: isAllClaimed ? undefined : errorText,
      });
    };

    try {
      await runGuardedSubmit(
        {
          name: 'vault-withdraw-claim-all',
          chainId: core.chainId,
          wagmiConfig,
          queryClient,
          startRun: tools.startTransactionRun,
          // a success is every token claimed: the last step landed
          analytics: {
            finish: MATOMO_EARN_EVENTS_TYPES.earnUsdWithdrawalClaimAll,
          },
          alsoRefetch: refetchScope,
        },
        () =>
          txFlow({
            refetchScope,
            transaction: { kind: 'vault-withdraw-claim-all', label: 'Claim' },
            // One step per token: one signature for every token when the wallet
            // supports EIP-5792, one transaction per token otherwise.
            callsFn: async () =>
              getUsdVaultWithdrawClaimCalls(address, claimOperations),
            // Sends one queue's claim. Throws on a rejected signature or a revert —
            // that is how the flow learns this token did not settle.
            sendStep: async (step, txStagesCallback) => {
              const index = claimIndex(step.stepId);
              const { redeemQueue, timestamps } = claimOperations[index];
              const claimArgs = [address, timestamps] as const;

              await core.performTransaction({
                getGasLimit: async (opts) =>
                  applyRoundUpTxParameter(
                    await redeemQueue.estimateGas.claim(claimArgs, opts),
                  ),
                sendTransaction: (opts) =>
                  redeemQueue.write.claim(claimArgs, opts),
                callback: async (tx) => {
                  // Use the mined hash: "speed up" or "cancel" in the wallet
                  // replaces the transaction, so the one from RECEIPT can be
                  // stale. Record it before the callback — a revert makes that
                  // throw, and the failed transaction still needs its link.
                  if (
                    tx.stage === TransactionCallbackStage.CONFIRMATION &&
                    tx.payload
                  )
                    claims[index].txHash = tx.payload.transactionHash;
                  await txStagesCallback(tx);
                },
              });
            },
            onSign: ({ ctx }) => {
              stages.sign(activeClaims(ctx), stepLabel(ctx));
            },
            onReceipt: ({ txHashOrCallId, isAA, ctx }) => {
              if (isAA) callId = txHashOrCallId;
              else claims[claimIndex(ctx.stepId)].txHash = txHashOrCallId;
              stages.pending(
                activeClaims(ctx),
                txHashOrCallId,
                isAA,
                stepLabel(ctx),
              );
            },
            onMultisigDone: ({ ctx }) => {
              for (const claim of activeClaims(ctx)) claim.status = 'submitted';
              stages.multisig();
            },
            onSuccess: async ({ txHash, ctx }) => {
              for (const claim of activeClaims(ctx)) {
                claim.status = 'claimed';
                // Sequential claims already have their mined hash from above;
                // a batch learns its only hash here.
                claim.txHash = claim.txHash ?? txHash;
              }
              // The step that ends the run reports it: a batch always, a loop only
              // on its last transaction.
              if (ctx.stepId === ctx.calls.at(-1)?.stepId) reportResult();
            },
            onFailure: ({ error, ctx }) => {
              console.error(error);
              const errorText = getErrorMessage(error);
              // A rejected signature is the user's choice, not a fault. Anything
              // else that got here failed — the flow reports a revert here too.
              const status =
                errorText === ErrorMessage.DENIED_SIG ? 'rejected' : 'failed';
              for (const claim of activeClaims(ctx)) claim.status = status;
              reportResult(errorText);
            },
          }),
      );
    } finally {
      setIsClaiming(false);
    }
  }, [tools, queryClient, claimOperations, core]);

  return { withdrawClaimAll, isClaiming };
};
