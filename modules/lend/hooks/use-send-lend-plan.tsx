import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { isAddressEqual } from 'viem';
import invariant from 'tiny-invariant';
import { TransactionCallbackStage } from '@lidofinance/lido-ethereum-sdk/core';

import { TxWouldRevertError } from 'modules/web3';
import {
  runGuardedSubmit,
  txFlowModalStages,
  txOutcomeTexts,
  txStepTexts,
  useTxSubmitTools,
  type TransactionModalContent,
} from 'shared/transaction-stage-modal';

import { recordLendTransaction } from '../pending-transactions';
import { LEND_TX_REFETCH_SCOPE } from '../query-keys';
import { padLendGasEstimate } from '../tx/gas';
import {
  LEND_PLAN_STEP,
  buildLendPlanSteps,
  findLendCallRevertMessage,
  getLendApproveStepId,
  readLendPlanPrerequisites,
  type LendPlanPrerequisites,
} from '../tx/plan-steps';

import type { ReactNode } from 'react';
import type { Address, Hash, TransactionReceipt, WalletClient } from 'viem';
import type { MATOMO_EVENT_TYPE } from 'consts/matomo';
import type { LendTokenApproval, LendTxPlan } from '../tx/actions';
import type { LendReceiptLogs } from '../tx/receipt-amounts';

// how long a node may need to serve the block of a step it has confirmed
const RECHECK_AFTER_STEP_MS = 2000;

// how long the success screen waits for the receipt of a batch
const BATCH_RECEIPT_TIMEOUT_MS = 8000;

const APPROVED_NOT_SENT =
  'Your tokens were approved, but the transaction was not sent. Retry to send it.';
const AUTHORIZED_NOT_SENT =
  'The transaction was prepared, but it was not sent. Retry to send it.';

type StepTitles = { sign: string; pending: string };

/**
 * When a check of the flow runs: before any step is sent, or before the
 * call, when the steps it needs may already be sent.
 */
export type LendCheckPhase = 'beforeSteps' | 'beforeCall';

type BuildSuccessContent = (
  logs: LendReceiptLogs | undefined,
) => TransactionModalContent;

// The call is mined: logs that cannot be read must not hide that, so the
// screen is then built without them.
const buildSuccess = (
  build: BuildSuccessContent,
  logs: LendReceiptLogs | undefined,
) => {
  try {
    return build(logs);
  } catch (error) {
    console.warn('[lend] the logs of the call were not read', error);
    return build(undefined);
  }
};

export type SendLendPlanArgs = {
  /** a constant of the flow, e.g. "lend-deposit": never shown */
  kind: string;
  /** the chain of the deployment the plan was built for */
  chainId: number;
  /** the account the plan was built for, right before this call */
  account: Address;
  /** the plan, or how to build it when that needs reads */
  plan: LendTxPlan | (() => Promise<LendTxPlan>);
  /** names the outcome: "Deposit" gives "Deposit failed" */
  action: string;
  /** the amount line under the titles of the call and of its outcome */
  amountLine: ReactNode;
  submitTitles: StepTitles;
  /** the amount line of an approval step */
  getApprovalLine: (approval: LendTokenApproval) => ReactNode;
  /**
   * The success screen, or how to build it from the logs of the mined call:
   * they hold the amounts of the block. The logs are missing when the
   * receipt could not be read.
   */
  success: TransactionModalContent | BuildSuccessContent;
  /** names the token in a balance or allowance message */
  tokenSymbol?: string;
  analytics?: { start?: MATOMO_EVENT_TYPE; finish?: MATOMO_EVENT_TYPE };
  /** the gas limit of the call for its estimate; the usual padding when omitted */
  padCallGasEstimate?: (gasEstimate: bigint) => bigint;
  /** runs before the steps and again before the call; throws to stop the flow */
  checkBeforeSubmit?: (phase: LendCheckPhase) => Promise<void>;
  onRetry?: () => void;
};

/**
 * Sends a Lend plan: the approvals and the authorization the account still
 * lacks, then the call. A wallet with batches signs them as one.
 */
export const useSendLendPlan = () => {
  const tools = useTxSubmitTools();
  const queryClient = useQueryClient();

  return useCallback(
    async ({
      kind,
      chainId,
      account,
      plan: planSource,
      action,
      amountLine,
      submitTitles,
      getApprovalLine,
      success,
      tokenSymbol,
      analytics = {},
      padCallGasEstimate = padLendGasEstimate,
      checkBeforeSubmit,
      onRetry,
    }: SendLendPlanArgs) => {
      invariant(tools, 'needs a connected wallet');
      const { txFlow, lidoSDK, wagmiConfig } = tools;
      const { core } = lidoSDK;
      const { publicClient } = core;

      return runGuardedSubmit(
        {
          name: kind,
          chainId,
          wagmiConfig,
          queryClient,
          startRun: tools.startTransactionRun,
          analytics,
          alsoRefetch: LEND_TX_REFETCH_SCOPE,
        },
        async () => {
          // The plan holds addresses of one chain and one account, so it is
          // sent only on that chain and by that account.
          invariant(
            core.chainId === chainId,
            'the wallet must be on the chain of the market',
          );
          invariant(
            isAddressEqual(tools.account, account),
            'the plan must be sent by the account it was built for',
          );
          // inside the guarded run, so a failure to build the plan is shown
          const plan =
            typeof planSource === 'function' ? await planSource() : planSource;

          const findCallRevert = () =>
            findLendCallRevertMessage({
              publicClient,
              account,
              call: plan.call,
              tokenSymbol,
            });

          // Stops the flow before the wallet when the call would revert. With
          // steps still to send the call cannot pass yet, so it is not run.
          // Right after a step of this flow the node can still answer from
          // the block before it, so a revert is then checked once more.
          let hasSentStep = false;
          const checkCall = async () => {
            await checkBeforeSubmit?.('beforeCall');
            let revertMessage = await findCallRevert();
            if (revertMessage && hasSentStep) {
              await new Promise((resolve) =>
                setTimeout(resolve, RECHECK_AFTER_STEP_MS),
              );
              revertMessage = await findCallRevert();
            }
            if (revertMessage) throw new TxWouldRevertError(revertMessage);
          };

          // the receipt of the call, once it is mined and read
          let callReceipt: TransactionReceipt | undefined;

          const approvalSteps = Object.fromEntries(
            plan.approvals.map((approval, approvalIndex) => [
              getLendApproveStepId(approvalIndex),
              txStepTexts(
                { sign: 'Confirm unlocking', pending: 'Unlocking in progress' },
                getApprovalLine(approval),
              ),
            ]),
          );
          const stages = txFlowModalStages<LendPlanPrerequisites>({
            dispatch: tools.dispatchTransactionModal,
            chainId: core.chainId,
            steps: {
              ...approvalSteps,
              // the one-off permission for the adapter to act on the position
              [LEND_PLAN_STEP.authorize]: txStepTexts({
                sign: 'Confirm preparation',
                pending: 'Preparation in progress',
              }),
              [LEND_PLAN_STEP.submit]: txStepTexts(submitTitles, amountLine),
            },
            success:
              typeof success === 'function'
                ? () => buildSuccess(success, callReceipt?.logs)
                : success,
            ...txOutcomeTexts(action, amountLine),
            retry: onRetry,
            interruptions: [
              {
                stepId: LEND_PLAN_STEP.authorize,
                message: AUTHORIZED_NOT_SENT,
              },
              ...plan.approvals
                .map((_, approvalIndex) => ({
                  stepId: getLendApproveStepId(approvalIndex),
                  message: APPROVED_NOT_SENT,
                }))
                .reverse(),
            ],
          });

          // not awaited: the rows are for the table, the flow goes on
          const recordMined = (
            txHash: Hash,
            receipt?:
              TransactionReceipt | Promise<TransactionReceipt | undefined>,
          ) =>
            void recordLendTransaction({
              publicClient,
              chainId,
              account,
              txHash,
              receipt,
            });

          return txFlow<LendPlanPrerequisites>({
            ...stages,
            // A batch reports only its hash. Its receipt is read here when the
            // success screen shows amounts from it; a failed read shows the
            // screen without them.
            onSuccess: async (args) => {
              if (args.isAA && args.txHash) {
                const receiptRead =
                  typeof success === 'function'
                    ? publicClient
                        .waitForTransactionReceipt({
                          hash: args.txHash,
                          timeout: BATCH_RECEIPT_TIMEOUT_MS,
                        })
                        .catch(() => undefined)
                    : undefined;
                // before the wait, so a page closed during it keeps the rows
                recordMined(args.txHash, receiptRead);
                callReceipt = await receiptRead;
              }
              return stages.onSuccess?.(args);
            },
            refetchScope: LEND_TX_REFETCH_SCOPE,
            transaction: { kind, label: action },
            prepare: async () => {
              // before any approval is sent
              await checkBeforeSubmit?.('beforeSteps');
              return readLendPlanPrerequisites({ publicClient, account, plan });
            },
            callsFn: async ({ isAA, data }) => {
              const steps = buildLendPlanSteps(plan, data);
              // A batch is signed as built. The call alone can be run first;
              // with steps before it only the check of the flow can.
              if (isAA) {
                if (steps.length === 1) await checkCall();
                else await checkBeforeSubmit?.('beforeSteps');
              }
              return steps;
            },
            sendStep: async (step, txStagesCallback) => {
              if (step.stepId === LEND_PLAN_STEP.submit) await checkCall();
              const walletClient = core.walletClient as WalletClient;
              invariant(
                walletClient.account &&
                  isAddressEqual(walletClient.account.address, account),
                'the wallet account changed',
              );
              const request = {
                to: step.to,
                data: step.data,
                value: step.value ?? 0n,
              };
              const padStepGasEstimate =
                step.stepId === LEND_PLAN_STEP.submit
                  ? padCallGasEstimate
                  : padLendGasEstimate;
              await core.performTransaction({
                account,
                getGasLimit: async ({ maxFeePerGas, maxPriorityFeePerGas }) =>
                  padStepGasEstimate(
                    await publicClient.estimateGas({
                      account,
                      maxFeePerGas,
                      maxPriorityFeePerGas,
                      ...request,
                    }),
                  ),
                sendTransaction: (options) =>
                  walletClient.sendTransaction({ ...options, ...request }),
                // The receipt the transaction was mined with: a sped-up one
                // has another hash. Read here, so a flow the page left is
                // recorded too.
                callback: (props) => {
                  if (
                    props.stage === TransactionCallbackStage.CONFIRMATION &&
                    props.payload
                  ) {
                    recordMined(props.payload.transactionHash, props.payload);
                    if (step.stepId === LEND_PLAN_STEP.submit) {
                      callReceipt = props.payload;
                    }
                  }
                  return txStagesCallback(props);
                },
              });
              hasSentStep = true;
            },
          });
        },
      );
    },
    [tools, queryClient],
  );
};
