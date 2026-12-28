import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  encodeFunctionData,
  getContract,
  type Address,
  type WalletClient,
} from 'viem';
import invariant from 'tiny-invariant';
import type { PopulatedTransaction } from '@lidofinance/lido-ethereum-sdk/core';

import {
  applyRoundUpTxParameter,
  Erc20AllowanceAbi,
  isStepSent,
  isStepSettled,
  TxSentDataUnavailableError,
  TxSettledError,
  web3Keys,
} from 'modules/web3';
import {
  depositModalStages,
  depositStepTexts,
  depositSuccessContent,
  getVaultRefetchScope,
  getDepositRoute,
  readDepositedShares,
  verifyDepositQuote,
  type CollectorContract,
  type DepositQueueWritableContract,
  type SyncDepositQueueWritableContract,
  type VaultQuote,
} from 'modules/mellow-meta-vaults';
import {
  runGuardedSubmit,
  useTxSubmitTools,
} from 'shared/transaction-stage-modal';
import { getTokenAddress } from 'config/networks/token-address';
import { getReferralAddress } from 'utils/get-referral-address';
import { ErrorMessage } from 'utils/getErrorMessage';
import { TOKENS } from 'consts/tokens';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { earnKeys } from 'features/earn/query-keys';

import { getSyncDepositQueueWritableContract } from '../../contracts';
import { ETH_VAULT_TOKEN_SYMBOL } from '../../consts';

// The steps of a stETH deposit: the queue takes wstETH, so the stETH is
// wrapped first. The approvals only for an allowance short of the amount
const STEP = {
  stethApprove: 'steth-approve',
  wrap: 'wrap',
  wstethApprove: 'wsteth-approve',
  deposit: 'deposit',
} as const;

type DepositStethArgs = {
  amount: bigint;
  referral: string | null;
};

// what every stage needs, read once before the first step
type DepositStethData = {
  address: Address;
  wstethAddress: Address;
  depositQueue: DepositQueueWritableContract;
  isSyncQueue: boolean;
  referralAddress: Address;
  // the wstETH the wrap gives for the stETH amount: what the queue receives
  wstethAmount: bigint;
  // Read here rather than taken from the form, so a retry after a confirmed
  // approval never approves again
  needsStethApprove: boolean;
  needsWstethApprove: boolean;
};

type UseEthVaultDepositStethArgs = {
  // quotes the deposit right before it is sent
  collector: CollectorContract;
  // The quote the form displays (for the wstETH the stETH wraps to) and its
  // refetch: the deposit is held to it. Undefined where no quote is displayed
  shownQuote: VaultQuote | undefined;
  refetchQuote: (() => unknown) | undefined;
  onRetry?: () => void;
};

export const useEthVaultDepositSteth = ({
  collector,
  shownQuote,
  refetchQuote,
  onRetry,
}: UseEthVaultDepositStethArgs) => {
  const tools = useTxSubmitTools();
  const queryClient = useQueryClient();

  const deposit = useCallback(
    async ({ amount, referral }: DepositStethArgs): Promise<boolean> => {
      invariant(tools, 'needs a connected wallet');
      const { account: address, txFlow, lidoSDK, wagmiConfig } = tools;
      const { core, wrap } = lidoSDK;
      const getWstethContract = (wstethAddress: Address) =>
        getContract({
          address: wstethAddress,
          abi: Erc20AllowanceAbi,
          client: {
            public: core.publicClient,
            wallet: core.walletClient as WalletClient,
          },
        });

      // Run right before the deposit is sent, as the last step before the
      // wallet is reached in both signing paths, after the wrap and any
      // approval: the quote re-read on the queue the deposit goes to must not
      // be worse than the displayed one. A better quote passes. With no quote
      // displayed for the amount any penalty stops the deposit. A stepwise
      // send also runs it once before the first step, so a quote that is
      // already worse stops the flow before the approval and the wrap
      const checkBeforeDeposit = async (data: DepositStethData) => {
        try {
          await verifyDepositQuote({
            shownQuote,
            amountIn: data.wstethAmount,
            collector,
            depositQueue: data.depositQueue,
            account: data.address,
          });
        } catch (error) {
          // The form shows the new quote before a next submit. It is quoted for
          // the wstETH of the form, whose rate may be the one that is old
          void queryClient.invalidateQueries({
            queryKey: web3Keys.wrap.wstethBySteth.all,
          });
          void refetchQuote?.();
          throw error;
        }
      };

      // shares the success stage shows, read once the deposit landed
      let receivedShares: bigint | undefined;
      // what the stETH wraps to, which the later steps move; known after
      // prepare, so these steps read it through getters
      let wrappedAmount = 0n;
      const stages = depositModalStages<DepositStethData>({
        dispatch: tools.dispatchTransactionModal,
        chainId: core.chainId,
        amount,
        token: TOKENS.steth,
        retry: onRetry,
        steps: {
          [STEP.stethApprove]: depositStepTexts.approve(amount, TOKENS.steth),
          [STEP.wrap]: depositStepTexts.wrap(amount, TOKENS.steth),
          get [STEP.wstethApprove]() {
            return depositStepTexts.approve(wrappedAmount, TOKENS.wsteth);
          },
          get [STEP.deposit]() {
            return depositStepTexts.deposit(wrappedAmount, TOKENS.wsteth);
          },
        },
        success: ({ data }) =>
          depositSuccessContent({
            amount: wrappedAmount,
            token: TOKENS.wsteth,
            willReceiveToken: ETH_VAULT_TOKEN_SYMBOL,
            receivedShares,
            isAsyncQueue: data ? !data.isSyncQueue : false,
          }),
        interruptions: [
          {
            stepId: STEP.stethApprove,
            message: ErrorMessage.DEPOSIT_INTERRUPTED,
          },
        ],
      });

      const { isSuccess } = await runGuardedSubmit(
        {
          name: 'vault-deposit-steth',
          chainId: core.chainId,
          wagmiConfig,
          queryClient,
          startRun: tools.startTransactionRun,
          analytics: {
            start: MATOMO_EARN_EVENTS_TYPES.earnEthDepositingStart,
            finish: MATOMO_EARN_EVENTS_TYPES.earnEthDepositingFinish,
            token: TOKENS.steth,
          },
          alsoRefetch: getVaultRefetchScope(earnKeys.ethVault.all),
        },
        () =>
          txFlow<DepositStethData>({
            refetchScope: getVaultRefetchScope(earnKeys.ethVault.all),
            transaction: {
              kind: 'vault-deposit',
              label: 'Deposit',
              token: TOKENS.steth,
              amount,
            },
            prepare: async ({ isAA }) => {
              const wstethAddress = getTokenAddress(
                core.chainId,
                TOKENS.wsteth,
              );
              invariant(wstethAddress, 'wstETH address not defined');

              const queueArgs = {
                publicClient: core.publicClient,
                walletClient: core.walletClient as WalletClient,
                token: TOKENS.wsteth,
              };
              const { depositQueue, isSyncQueue } = getDepositRoute({
                syncQueue: getSyncDepositQueueWritableContract(queueArgs),
              });
              const [referralAddress, wstethAmount, stethAllowance] =
                await Promise.all([
                  getReferralAddress(referral, core.publicClient),
                  wrap.convertStethToWsteth(amount),
                  wrap.getStethForWrapAllowance(address),
                ]);
              const wstethAllowance = await getWstethContract(
                wstethAddress,
              ).read.allowance([address, depositQueue.address]);

              const data = {
                address,
                wstethAddress,
                depositQueue,
                isSyncQueue,
                referralAddress,
                wstethAmount,
                needsStethApprove: stethAllowance < amount,
                needsWstethApprove: wstethAllowance < wstethAmount,
              };
              wrappedAmount = data.wstethAmount;
              // a batch is checked once built, see callsFn
              if (!isAA) await checkBeforeDeposit(data);
              return data;
            },
            // every step joins the batch for AA wallets and goes as a separate
            // transaction otherwise. A batch is signed as built, so it is checked
            // once built; a stepwise send checks right before the deposit
            callsFn: async ({ isAA, data }) => {
              const props = { value: amount };
              const calls = [
                data.needsStethApprove && {
                  stepId: STEP.stethApprove,
                  // the SDK types the approval wider than the call it returns
                  ...((await wrap.approveStethForWrapPopulateTx(
                    props,
                  )) as PopulatedTransaction),
                },
                {
                  stepId: STEP.wrap,
                  ...(await wrap.wrapStethPopulateTx(props)),
                },
                data.needsWstethApprove && {
                  stepId: STEP.wstethApprove,
                  to: data.wstethAddress,
                  data: encodeFunctionData({
                    abi: Erc20AllowanceAbi,
                    functionName: 'approve',
                    args: [data.depositQueue.address, data.wstethAmount],
                  }),
                },
                {
                  stepId: STEP.deposit,
                  to: data.depositQueue.address,
                  data: encodeFunctionData({
                    abi: data.depositQueue.abi,
                    functionName: 'deposit',
                    args: [data.wstethAmount, data.referralAddress, []],
                  }),
                },
              ];
              if (isAA) await checkBeforeDeposit(data);
              return calls;
            },
            sendStep: async (step, txStagesCallback, { data }) => {
              const props = { value: amount, callback: txStagesCallback };
              if (step.stepId === STEP.stethApprove) {
                await wrap.approveStethForWrap(props);
                return;
              }
              if (step.stepId === STEP.wrap) {
                await wrap.wrapSteth(props);
                return;
              }
              if (step.stepId === STEP.wstethApprove) {
                const wstethContract = getWstethContract(data.wstethAddress);
                const approveArgs = [
                  data.depositQueue.address,
                  data.wstethAmount,
                ] as const;
                await core.performTransaction({
                  getGasLimit: (opts) =>
                    wstethContract.estimateGas.approve(approveArgs, opts),
                  sendTransaction: (opts) =>
                    wstethContract.write.approve(approveArgs, opts),
                  callback: txStagesCallback,
                });
                return;
              }
              await checkBeforeDeposit(data);
              // Both async and sync deposit queue ABIs expose an identical
              // `deposit(assets, referral, merkleProof)`, see useDeposit
              const depositFn: SyncDepositQueueWritableContract['write']['deposit'] =
                data.depositQueue.write.deposit;
              const estimateDepositGasFn =
                data.depositQueue.estimateGas.deposit;
              const depositArgs = [
                data.wstethAmount,
                data.referralAddress,
                [],
              ] as const;
              await core.performTransaction({
                getGasLimit: async (opts) =>
                  applyRoundUpTxParameter(
                    await estimateDepositGasFn(depositArgs, opts),
                  ),
                sendTransaction: (opts) => depositFn(depositArgs, opts),
                callback: txStagesCallback,
              });
            },
            ...stages,
            onSuccess: async (props) => {
              const { txHash, ctx } = props;
              if (
                ctx.stepId === STEP.deposit &&
                txHash &&
                ctx.data.isSyncQueue
              ) {
                receivedShares = await readDepositedShares({
                  publicClient: core.publicClient,
                  txHash,
                  account: ctx.data.address,
                });
              }
              return stages.onSuccess?.(props);
            },
            onFailure: async (props) => {
              const { error, ctx } = props;
              const cause =
                error instanceof TxSettledError ? error.cause : error;
              // The wrap landed but the deposit did not: it was never sent (an
              // approval or the deposit failed before reaching the chain, or the
              // quote changed) or it reverted. The funds are wstETH now and a
              // retry of a stETH deposit would wrap again: whatever stopped the
              // deposit, the user must learn where the funds are. A deposit that
              // settled, or was sent and never read back and so may have landed,
              // keeps its own error.
              // A deposit that was sent and reverted gets the same copy ("…the
              // deposit was not sent") and Matomo event. Accepted: what the user
              // needs here is that the funds are wstETH and the deposit did not
              // happen, and a separate revert copy would not change what they do
              const isDepositOutcomeUnknown =
                isStepSent(ctx, STEP.deposit) &&
                error instanceof TxSentDataUnavailableError;
              if (
                isStepSettled(ctx, STEP.wrap) &&
                !isStepSettled(ctx, STEP.deposit) &&
                !isDepositOutcomeUnknown
              ) {
                console.error(cause);
                // no retry: it would wrap again
                tools.dispatchTransactionModal({
                  type: 'error',
                  title: 'Deposit failed',
                  description: ErrorMessage.DEPOSIT_WRAPPED_INTERRUPTED,
                });
                return;
              }
              return stages.onFailure?.(props);
            },
          }),
      );

      // deposited (or proposed to a multisig): the form resets
      return isSuccess;
    },
    [tools, queryClient, collector, shownQuote, refetchQuote, onRetry],
  );

  return { deposit };
};
