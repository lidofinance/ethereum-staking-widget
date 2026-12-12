import { useCallback } from 'react';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import {
  encodeFunctionData,
  getContract,
  type Address,
  type WalletClient,
} from 'viem';
import invariant from 'tiny-invariant';

import {
  applyRoundUpTxParameter,
  Erc20AllowanceAbi,
  QuoteMismatchError,
} from 'modules/web3';
import {
  runGuardedSubmit,
  useTxSubmitTools,
} from 'shared/transaction-stage-modal';
import { getTokenAddress } from 'config/networks/token-address';
import { getReferralAddress } from 'utils/get-referral-address';
import { ErrorMessage } from 'utils/getErrorMessage';
import { type Token, TOKENS } from 'consts/tokens';
import { MATOMO_EVENT_TYPE } from 'consts/matomo';
import {
  AsyncDepositQueueGetter,
  SyncDepositQueueGetter,
} from '../types/deposit-queue-getter';
import {
  CollectorContract,
  DepositQueueWritableContract,
  SyncDepositQueueWritableContract,
} from '../types/contracts';
import { getDepositRoute } from '../utils/deposit-route';
import {
  readDepositQuote,
  readSyncDepositPenalty,
  verifyShownQuote,
  type VaultQuote,
} from '../utils/quote';
import { readDepositedShares } from '../utils/read-deposited-shares';
import {
  depositModalStages,
  depositStepTexts,
  depositSuccessContent,
} from './deposit-modal-stages';

type DepositArgs = {
  amount: bigint;
  token: Token;
  referral: string | null;
};

// The steps of a deposit: the approvals only for a token short of allowance,
// the reset only for USDT, which rejects a non-zero to non-zero approval
const STEP = {
  resetApprove: 'reset-approve',
  approve: 'approve',
  deposit: 'deposit',
} as const;

// what every stage needs, read once before the first step
type DepositData = {
  address: Address;
  tokenAddress: Address;
  depositQueue: DepositQueueWritableContract;
  isSyncQueue: boolean;
  referralAddress: Address;
  // Read here rather than taken from the form, so a retry after a confirmed
  // approval never approves again
  needsApprove: boolean;
  needsApprovalReset: boolean;
};

type UseDepositArgs<DepositQueueToken extends string> = {
  // the token's sync queue, which every token that has one deposits through,
  // and the async queue of a token without one, see getDepositRoute
  syncDepositQueueGetter: SyncDepositQueueGetter<DepositQueueToken>;
  asyncDepositQueueGetter?: AsyncDepositQueueGetter<DepositQueueToken>;
  // quotes the deposit right before it is sent
  collector: CollectorContract;
  // The quote the form displays and its refetch: the deposit is held to it.
  // Required, so a caller states it: undefined only where no quote is
  // displayed
  shownQuote: VaultQuote | undefined;
  refetchQuote: (() => unknown) | undefined;
  // the vault's share token, shown on success
  willReceiveToken: string;
  onRetry?: () => void;
  matomoEventStart: MATOMO_EVENT_TYPE;
  matomoEventSuccess: MATOMO_EVENT_TYPE;
  // the vault's reads: refetched after every submit, see getVaultRefetchScope
  refetchScope: readonly QueryKey[];
};

export const useDeposit = <DepositQueueToken extends string>({
  syncDepositQueueGetter,
  asyncDepositQueueGetter,
  collector,
  shownQuote,
  refetchQuote,
  willReceiveToken,
  onRetry,
  matomoEventStart,
  matomoEventSuccess,
  refetchScope,
}: UseDepositArgs<DepositQueueToken>) => {
  const tools = useTxSubmitTools();
  const queryClient = useQueryClient();

  const deposit = useCallback(
    async ({ amount, token, referral }: DepositArgs) => {
      invariant(tools, 'needs a connected wallet');
      const { account: address, txFlow, lidoSDK, wagmiConfig } = tools;
      const { core } = lidoSDK;
      const msgValue = token === TOKENS.eth ? amount : 0n;
      const getTokenContract = (tokenAddress: Address) =>
        getContract({
          address: tokenAddress,
          abi: Erc20AllowanceAbi,
          client: {
            public: core.publicClient,
            wallet: core.walletClient as WalletClient,
          },
        });

      // Run right before the deposit is sent, as the last step before the
      // wallet is reached in both signing paths, after any approval: the quote
      // re-read on the queue the deposit goes to must not be worse than the
      // displayed one. A better quote passes. The quote includes the sync
      // queue's current penalty, so a penalty set or raised since the form
      // quoted stops the deposit here. With no quote displayed there is
      // nothing to hold the deposit to: any penalty stops it, so a deposit
      // nobody saw priced is never charged one. Only an upgrade deposits with
      // no quote displayed, so the stop says the upgrade is unavailable
      const checkBeforeDeposit = async (data: DepositData) => {
        if (!shownQuote) {
          if ((await readSyncDepositPenalty(data.depositQueue)) > 0n) {
            throw new QuoteMismatchError(ErrorMessage.UPGRADE_UNAVAILABLE);
          }
          return;
        }
        try {
          await verifyShownQuote({
            shownQuote,
            amountIn: amount,
            refreshQuote: () =>
              readDepositQuote({
                collector,
                depositQueue: data.depositQueue,
                amount,
                account: data.address,
              }),
          });
        } catch (error) {
          // the form shows the new quote before a next submit
          void refetchQuote?.();
          throw error;
        }
      };

      // shares the success stage shows, read once the deposit landed
      let receivedShares: bigint | undefined;
      const stages = depositModalStages<DepositData>({
        dispatch: tools.dispatchTransactionModal,
        chainId: core.chainId,
        amount,
        token,
        retry: onRetry,
        steps: {
          [STEP.resetApprove]: depositStepTexts.approve(0n, token),
          [STEP.approve]: depositStepTexts.approve(amount, token),
          [STEP.deposit]: depositStepTexts.deposit(amount, token),
        },
        success: ({ data }) =>
          depositSuccessContent({
            amount,
            token,
            willReceiveToken,
            receivedShares,
            isAsyncQueue: data ? !data.isSyncQueue : false,
          }),
        interruptions: [
          { stepId: STEP.approve, message: ErrorMessage.DEPOSIT_INTERRUPTED },
          {
            stepId: STEP.resetApprove,
            message: ErrorMessage.DEPOSIT_RESET_INTERRUPTED,
          },
        ],
      });

      const { isSuccess } = await runGuardedSubmit(
        {
          name: 'vault-deposit',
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
          txFlow<DepositData>({
            refetchScope,
            transaction: {
              kind: 'vault-deposit',
              label: 'Deposit',
              token,
              amount,
            },
            prepare: async () => {
              const tokenAddress = getTokenAddress(core.chainId, token);
              invariant(tokenAddress, 'Token address is not defined');

              const queueArgs = {
                publicClient: core.publicClient,
                walletClient: core.walletClient as WalletClient,
                token: token as DepositQueueToken,
              };
              const { depositQueue, isSyncQueue } = getDepositRoute({
                syncQueue: syncDepositQueueGetter(queueArgs),
                asyncQueue: asyncDepositQueueGetter?.(queueArgs),
              });
              const referralAddress = await getReferralAddress(
                referral,
                core.publicClient,
              );

              let needsApprove = false;
              let needsApprovalReset = false;
              if (token !== TOKENS.eth) {
                const allowance = await getTokenContract(
                  tokenAddress,
                ).read.allowance([address, depositQueue.address]);
                needsApprove = allowance < amount;
                needsApprovalReset =
                  token === TOKENS.usdt && needsApprove && allowance > 0n;
              }

              return {
                address,
                tokenAddress,
                depositQueue,
                isSyncQueue,
                referralAddress,
                needsApprove,
                needsApprovalReset,
              };
            },
            // the approvals join the batch for AA wallets and go as separate
            // transactions otherwise. A batch is signed as built, so it is
            // checked once built; a stepwise send checks right before the deposit
            callsFn: async ({ isAA, data }) => {
              const approve = (value: bigint) =>
                encodeFunctionData({
                  abi: Erc20AllowanceAbi,
                  functionName: 'approve',
                  args: [data.depositQueue.address, value],
                });
              const calls = [
                data.needsApprove &&
                  data.needsApprovalReset && {
                    stepId: STEP.resetApprove,
                    to: data.tokenAddress,
                    data: approve(0n),
                  },
                data.needsApprove && {
                  stepId: STEP.approve,
                  to: data.tokenAddress,
                  data: approve(amount),
                },
                {
                  stepId: STEP.deposit,
                  to: data.depositQueue.address,
                  data: encodeFunctionData({
                    abi: data.depositQueue.abi,
                    functionName: 'deposit',
                    args: [amount, data.referralAddress, []],
                  }),
                  value: msgValue,
                },
              ];
              if (isAA) await checkBeforeDeposit(data);
              return calls;
            },
            sendStep: async (step, txStagesCallback, { data }) => {
              if (step.stepId !== STEP.deposit) {
                const tokenContract = getTokenContract(data.tokenAddress);
                const approveArgs = [
                  data.depositQueue.address,
                  step.stepId === STEP.resetApprove ? 0n : amount,
                ] as const;
                await core.performTransaction({
                  getGasLimit: (opts) =>
                    tokenContract.estimateGas.approve(approveArgs, opts),
                  sendTransaction: (opts) =>
                    tokenContract.write.approve(approveArgs, opts),
                  callback: txStagesCallback,
                });
                return;
              }
              await checkBeforeDeposit(data);
              // Both async and sync deposit queue ABIs expose an identical
              // `deposit(assets, referral, merkleProof)`. Casting to the sync
              // variant gives accurate call-site types while avoiding the
              // uncallable union that TypeScript produces for `Async | Sync`
              const depositFn: SyncDepositQueueWritableContract['write']['deposit'] =
                data.depositQueue.write.deposit;
              const estimateDepositGasFn =
                data.depositQueue.estimateGas.deposit;
              const depositArgs = [amount, data.referralAddress, []] as const;
              await core.performTransaction({
                getGasLimit: async (opts) =>
                  applyRoundUpTxParameter(
                    await estimateDepositGasFn(depositArgs, {
                      ...opts,
                      value: msgValue,
                    }),
                  ),
                sendTransaction: (opts) =>
                  depositFn(depositArgs, { ...opts, value: msgValue }),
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
          }),
      );

      // deposited (or proposed to a multisig): the form resets
      return isSuccess;
    },
    [
      tools,
      queryClient,
      syncDepositQueueGetter,
      asyncDepositQueueGetter,
      collector,
      shownQuote,
      refetchQuote,
      willReceiveToken,
      refetchScope,
      matomoEventStart,
      matomoEventSuccess,
      onRetry,
    ],
  );

  return { deposit };
};
