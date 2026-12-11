import { useCallback } from 'react';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { encodeFunctionData } from 'viem';
import invariant from 'tiny-invariant';

import {
  useMainnetOnlyWagmi,
  applyRoundUpTxParameter,
  isStepSettled,
  QuoteMismatchError,
  TxSentDataUnavailableError,
} from 'modules/web3';
import {
  runGuardedSubmit,
  useTxSubmitTools,
} from 'shared/transaction-stage-modal';
import { MATOMO_EVENT_TYPE } from 'consts/matomo';
import { ErrorMessage, getError } from 'utils';
import { overrideWithQAMockBigInt } from 'utils/qa';
import {
  CollectorContract,
  OracleContract,
  AsyncRedeemQueueWritableContract,
  SyncRedeemQueueWritableContract,
} from '../types/contracts';
import { COLLECTOR_CONFIG } from '../consts';
import {
  isSyncRedeemReportUsable,
  meetsSyncRedeemRequirements,
} from '../utils/sync-redeem-requirements';
import {
  readWithdrawQuote,
  verifyShownQuote,
  type VaultQuote,
} from '../utils/quote';
import {
  INSTANT_WITHDRAWAL_UNAVAILABLE,
  withdrawModalStages,
} from './withdraw-modal-stages';

const QA_REMAINING_DAILY_LIMIT_KEY =
  'mock-qa-helpers-mellow-sync-redeem-remaining-daily-limit';
const QA_LIQUID_ASSETS_KEY = 'mock-qa-helpers-mellow-sync-redeem-liquid-assets';
// Set to "0" to simulate a stale oracle report.
const QA_REPORT_TIMESTAMP_KEY =
  'mock-qa-helpers-mellow-sync-redeem-report-timestamp';

// the one step of a withdrawal; which queue it goes to is decided in prepare
const STEP = { redeem: 'redeem' } as const;

type SyncWithdrawAvailability =
  | { status: 'available' }
  | { status: 'unavailable' }
  | { status: 'unknown'; error: unknown };

// what every stage needs: the route, settled once before the first step
type WithdrawData = {
  // set when the instant (sync) queue takes the redemption
  syncQueue?: SyncRedeemQueueWritableContract;
};

// Errors that end at the wallet, before anything reached the chain: no point
// re-reading the sync queue for them
const USER_ACTION_ERRORS: readonly string[] = [
  ErrorMessage.DENIED_SIG,
  ErrorMessage.ENABLE_BLIND_SIGNING,
  ErrorMessage.DEVICE_LOCKED,
];

type UseWithdrawArgs = {
  asyncRedeemQueue: AsyncRedeemQueueWritableContract;
  syncRedeemQueue?: SyncRedeemQueueWritableContract; // Omit for async-only queues
  // the vault's oracle; the sync queue prices a redemption with its report
  oracle: OracleContract;
  collector: CollectorContract;
  // The quote the form displays and its refetch: the withdrawal is held to
  // it. Required, so a caller states it: undefined only where no quote is
  // displayed
  shownQuote: VaultQuote | undefined;
  refetchQuote: (() => unknown) | undefined;
  // the vault's share token, by its key
  token: string;
  // the token the success stage says to claim later
  willReceiveToken: string;
  onRetry?: () => void;
  matomoEventStart?: MATOMO_EVENT_TYPE;
  matomoEventSuccess?: MATOMO_EVENT_TYPE;
  // the vault's reads: refetched after every submit, see getVaultRefetchScope
  refetchScope: readonly QueryKey[];
};

type WithdrawArgs = {
  amount: bigint;
};

export const useWithdraw = ({
  asyncRedeemQueue,
  syncRedeemQueue,
  oracle,
  collector,
  shownQuote,
  refetchQuote,
  token,
  willReceiveToken,
  onRetry,
  matomoEventStart,
  matomoEventSuccess,
  refetchScope,
}: UseWithdrawArgs) => {
  const tools = useTxSubmitTools();
  const queryClient = useQueryClient();
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const withdraw = useCallback(
    async ({ amount }: WithdrawArgs): Promise<boolean> => {
      invariant(tools, 'needs a connected wallet');
      const { account: address, txFlow, lidoSDK, wagmiConfig } = tools;
      const { core } = lidoSDK;

      // The sync queue's own terms, which the Collector does not check. It
      // reverts on a stale, suspicious or zero report (StaleReport,
      // InvalidReport). It pays out with its `penaltyD6` while the async
      // queue charges none: a non-zero sync penalty makes the async queue
      // cheaper, so route there
      const checkSyncTerms = async (
        syncQueue: SyncRedeemQueueWritableContract,
      ) => {
        invariant(publicClientMainnet, 'Public client is not available');

        const [asset, [penaltyD6, maxAge], block] = await Promise.all([
          syncQueue.read.asset(),
          syncQueue.read.syncRedeemParams(),
          publicClientMainnet.getBlock(),
        ]);
        if (penaltyD6 > 0n) return false;
        const report = await oracle.read.getReport([asset]);

        return isSyncRedeemReportUsable({
          report: {
            ...report,
            timestamp: Number(
              overrideWithQAMockBigInt(
                BigInt(report.timestamp),
                QA_REPORT_TIMESTAMP_KEY,
              ),
            ),
          },
          maxAge,
          // The contract compares with the block time, not the user's clock
          nowSeconds: Number(block.timestamp),
        });
      };

      const checkSyncWithdrawAvailability = async (
        syncQueue: SyncRedeemQueueWritableContract,
      ) => {
        const [, actualRemainingDailyLimit] =
          await syncQueue.read.remainingDailyLimit();
        const remainingDailyLimit = overrideWithQAMockBigInt(
          actualRemainingDailyLimit,
          QA_REMAINING_DAILY_LIMIT_KEY,
        );

        // Eager return to save rpc calls, duplicates predicate from meetsSyncRedeemRequirements
        if (amount > remainingDailyLimit) return false;

        const [
          { assets, isWithdrawalPossible },
          actualLiquidAssets,
          areSyncTermsMet,
        ] = await Promise.all([
          collector.read.getWithdrawalParams([
            amount,
            syncQueue.address,
            COLLECTOR_CONFIG,
          ]) as Promise<{ assets: bigint; isWithdrawalPossible: boolean }>,
          syncQueue.read.getLiquidAssets(),
          checkSyncTerms(syncQueue),
        ]);
        const liquidAssets = overrideWithQAMockBigInt(
          actualLiquidAssets,
          QA_LIQUID_ASSETS_KEY,
        );

        if (!areSyncTermsMet) return false;

        return meetsSyncRedeemRequirements({
          isWithdrawalPossible,
          requestedShares: amount,
          requestedAssets: assets,
          remainingDailyLimit,
          liquidAssets,
        });
      };

      const getSyncWithdrawAvailability =
        async (): Promise<SyncWithdrawAvailability> => {
          // Async-only queue: there is no instant route to check.
          if (!syncRedeemQueue) return { status: 'unavailable' };

          try {
            return (await checkSyncWithdrawAvailability(syncRedeemQueue))
              ? { status: 'available' }
              : { status: 'unavailable' };
          } catch (error) {
            return { status: 'unknown', error };
          }
        };

      const asyncWithdrawArgs = [amount] as const;
      const syncWithdrawArgs = [amount, address] as const;

      // The quote is re-read right before sending, as the last step before
      // the wallet is reached in both signing paths, on the queue the
      // withdrawal goes to. Only a worse quote than the displayed one stops
      // the withdrawal; a better one passes. The form displays the async
      // queue's quote: the Collector prices a redemption by the queue's asset
      // alone (oracle price, less the redeem fee), so the sync queue of the
      // same asset quotes the same, and its own penalty routes to the async
      // queue in prepare
      const checkBeforeRedeem = async ({ syncQueue }: WithdrawData) => {
        // A penalty set on the sync queue since prepare: the instant route
        // would charge it, so stop here; the next attempt goes async
        const syncPenaltyCheck = syncQueue?.read
          .syncRedeemParams()
          .then(([penaltyD6]) => {
            if (penaltyD6 > 0n) throw new QuoteMismatchError();
          });
        try {
          await Promise.all([
            syncPenaltyCheck,
            verifyShownQuote({
              shownQuote,
              amountIn: amount,
              refreshQuote: () =>
                readWithdrawQuote({
                  collector,
                  redeemQueue: syncQueue ?? asyncRedeemQueue,
                  shares: amount,
                }),
            }),
          ]);
        } catch (error) {
          // the form shows the new quote before a next submit
          if (error instanceof QuoteMismatchError) void refetchQuote?.();
          throw error;
        }
      };

      const stages = withdrawModalStages<WithdrawData>({
        dispatch: tools.dispatchTransactionModal,
        chainId: core.chainId,
        retry: onRetry,
        stepId: STEP.redeem,
        amount,
        token,
        willReceiveToken,
        isInstant: (data) => !!data?.syncQueue,
      });

      const { isSuccess } = await runGuardedSubmit(
        {
          name: 'vault-withdraw',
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
          txFlow<WithdrawData>({
            refetchScope,
            transaction: {
              kind: 'vault-withdraw',
              label: 'Withdrawal',
              token,
              amount,
            },
            prepare: async () => {
              const availability = await getSyncWithdrawAvailability();
              if (availability.status === 'unknown') {
                console.error(
                  'Failed to check instant withdrawal availability, falling back to the async redeem queue',
                  availability.error,
                );
              }
              return {
                syncQueue:
                  availability.status === 'available'
                    ? syncRedeemQueue
                    : undefined,
              };
            },
            // a batch is signed as built, so it is checked once built; a
            // stepwise send checks right before the redemption
            callsFn: async ({ isAA, data }) => {
              const { syncQueue } = data;
              const calls = [
                syncQueue
                  ? {
                      stepId: STEP.redeem,
                      to: syncQueue.address,
                      data: encodeFunctionData({
                        abi: syncQueue.abi,
                        functionName: 'redeem',
                        args: syncWithdrawArgs,
                      }),
                    }
                  : {
                      stepId: STEP.redeem,
                      to: asyncRedeemQueue.address,
                      data: encodeFunctionData({
                        abi: asyncRedeemQueue.abi,
                        functionName: 'redeem',
                        args: asyncWithdrawArgs,
                      }),
                    },
              ];
              if (isAA) await checkBeforeRedeem(data);
              return calls;
            },
            sendStep: async (_step, txStagesCallback, { data }) => {
              await checkBeforeRedeem(data);
              const { syncQueue } = data;
              if (syncQueue) {
                await core.performTransaction({
                  getGasLimit: async (opts) =>
                    applyRoundUpTxParameter(
                      await syncQueue.estimateGas.redeem(
                        syncWithdrawArgs,
                        opts,
                      ),
                    ),
                  sendTransaction: (opts) =>
                    syncQueue.write.redeem(syncWithdrawArgs, opts),
                  callback: txStagesCallback,
                });
                return;
              }
              await core.performTransaction({
                getGasLimit: async (opts) =>
                  applyRoundUpTxParameter(
                    await asyncRedeemQueue.estimateGas.redeem(
                      asyncWithdrawArgs,
                      opts,
                    ),
                  ),
                sendTransaction: (opts) =>
                  asyncRedeemQueue.write.redeem(asyncWithdrawArgs, opts),
                callback: txStagesCallback,
              });
            },
            ...stages,
            onFailure: async (props) => {
              const { error, ctx } = props;
              // The redemption is on chain, only a follow-up read failed: the
              // flow resolves as a success and the modal says so. Re-reading
              // the sync queue here would see the capacity this very
              // redemption used and misreport it as "instant withdrawal
              // unavailable". Same for a redemption that was sent but could
              // not be read back: it may have landed. A changed quote says
              // nothing about the instant route
              const isOutcomeKnownOrUnsent =
                isStepSettled(ctx, STEP.redeem) ||
                error instanceof TxSentDataUnavailableError ||
                error instanceof QuoteMismatchError;
              const isUserActionError = USER_ACTION_ERRORS.includes(
                getError(error),
              );
              // An instant redemption that did not land may have lost its
              // buffer to others in the meantime: tell the user to take the
              // standard route rather than retry into the same failure
              if (
                ctx.data?.syncQueue &&
                !isOutcomeKnownOrUnsent &&
                !isUserActionError
              ) {
                const availability = await getSyncWithdrawAvailability();
                if (availability.status === 'unknown') {
                  console.error(
                    'Failed to recheck instant withdrawal availability after the transaction error',
                    availability.error,
                  );
                }
                if (availability.status === 'unavailable') {
                  console.error(error);
                  tools.dispatchTransactionModal({
                    type: 'error',
                    ...INSTANT_WITHDRAWAL_UNAVAILABLE,
                  });
                  return;
                }
              }
              return stages.onFailure?.(props);
            },
          }),
      );

      // redeemed (or proposed to a multisig): the form resets and refetches
      return isSuccess;
    },
    [
      tools,
      queryClient,
      asyncRedeemQueue,
      collector,
      refetchScope,
      matomoEventStart,
      matomoEventSuccess,
      onRetry,
      oracle,
      publicClientMainnet,
      refetchQuote,
      shownQuote,
      syncRedeemQueue,
      token,
      willReceiveToken,
    ],
  );

  return {
    withdraw,
  };
};
