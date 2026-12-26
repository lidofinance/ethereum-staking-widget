import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TransactionCallbackStage } from '@lidofinance/lido-ethereum-sdk/core';
import { ExecutionRevertedError } from 'viem';

import type { Address, Hash } from 'viem';
import type { TxFlowArgs } from 'modules/web3/tx-flow/types';
import type { LendTxPlan } from '../../tx/actions';

const ACCOUNT: Address = '0x0000000000000000000000000000000000000001';
const OTHER_ACCOUNT: Address = '0x0000000000000000000000000000000000000002';
const TOKEN: Address = '0x0000000000000000000000000000000000000003';
const VAULT: Address = '0x0000000000000000000000000000000000000004';
const CHAIN_ID = 1;

type SentRequest = { to: string; value: bigint; gas?: bigint };

const state = vi.hoisted(() => ({
  isAA: false,
  chainId: 1,
  walletAccount: '0x0000000000000000000000000000000000000001',
  allowance: 0n,
  callError: undefined as Error | undefined,
  // how many dry runs fail before they pass; none when undefined
  failingCalls: undefined as number | undefined,
  callCount: 0,
  sent: [] as { to: string; value: bigint; gas?: bigint }[],
  batches: [] as { to: string }[][],
  // the receipt a sent transaction reports; none when undefined
  receipt: undefined as
    { status: 'success'; transactionHash: string; logs?: object[] } | undefined,
  // what reading the receipt of a batch gives; the read fails when undefined
  batchReceipt: undefined as { logs: object[] } | undefined,
  // the hash a batch reports; none when undefined
  batchTxHash: undefined as string | undefined,
  recordTransaction: vi.fn(),
  toast: vi.fn(),
}));

vi.mock('@lidofinance/lido-app-ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@lidofinance/lido-app-ui')>()),
  toast: state.toast,
}));
vi.mock('shared/transaction-stage-modal', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('shared/transaction-stage-modal')>();
  const { runTxFlow } = await import('modules/web3/tx-flow/run-tx-flow');
  const publicClient = {
    readContract: async () => state.allowance,
    call: async () => {
      state.callCount += 1;
      const isOverFailures =
        state.failingCalls !== undefined &&
        state.callCount > state.failingCalls;
      if (state.callError && !isOverFailures) throw state.callError;
      return { data: '0x' };
    },
    estimateGas: async () => 100_000n,
    waitForTransactionReceipt: async () => {
      if (!state.batchReceipt) throw new Error('no receipt');
      return state.batchReceipt;
    },
  };
  return {
    ...actual,
    useTxSubmitTools: () => ({
      account: ACCOUNT,
      txFlow: (args: TxFlowArgs) =>
        runTxFlow(args, {
          address: ACCOUNT,
          isAA: state.isAA,
          validateAddress: async () => true,
          isCurrent: () => true,
          sendAACalls: async (calls, callback) => {
            state.batches.push(calls as { to: string }[]);
            await callback({
              stage: TransactionCallbackStage.DONE,
              txHash: state.batchTxHash as Hash | undefined,
            });
          },
        }),
      lidoSDK: {
        core: {
          chainId: state.chainId,
          publicClient,
          walletClient: {
            account: { address: state.walletAccount },
            sendTransaction: async (request: SentRequest) => {
              state.sent.push(request);
              return '0x01';
            },
          },
          performTransaction: async ({
            getGasLimit,
            sendTransaction,
            callback,
          }: {
            getGasLimit: (options: object) => Promise<bigint>;
            sendTransaction: (options: object) => Promise<string>;
            callback: (props: object) => Promise<unknown>;
          }) => {
            const gas = await getGasLimit({});
            await sendTransaction({ gas });
            if (state.receipt) {
              // the hash it was sent with; a sped-up one is mined with another
              await callback({
                stage: TransactionCallbackStage.RECEIPT,
                payload: '0x5e',
              });
              await callback({
                stage: TransactionCallbackStage.CONFIRMATION,
                payload: state.receipt,
              });
            }
            await callback({ stage: TransactionCallbackStage.DONE });
          },
        },
      },
      wagmiConfig: {},
      dispatchTransactionModal: vi.fn(),
      dispatchAsyncModal: vi.fn(),
      startTransactionRun: () => () => undefined,
    }),
  };
});
vi.mock('wagmi/actions', () => ({
  getConnection: () => ({ chainId: state.chainId }),
}));
vi.mock('utils/track-matomo-event', () => ({ trackMatomoEvent: vi.fn() }));
vi.mock('../../pending-transactions', () => ({
  recordLendTransaction: state.recordTransaction,
}));

import { useSendLendPlan, type SendLendPlanArgs } from '../use-send-lend-plan';

const plan: LendTxPlan = {
  approvals: [{ token: TOKEN, spender: VAULT, amount: 5n }],
  call: { to: VAULT, data: '0x1234', value: 0n },
};

// Hooks run during a server render; the returned function is then driven
// outside of React like a form submit would
const renderHook = <T,>(useHook: () => T): T => {
  let result: T | undefined;
  const Probe = () => {
    result = useHook();
    return null;
  };
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <Probe />
    </QueryClientProvider>,
  );
  return result as T;
};

const send = (args: Partial<SendLendPlanArgs> = {}) =>
  renderHook(useSendLendPlan)({
    kind: 'lend-test',
    chainId: CHAIN_ID,
    account: ACCOUNT,
    plan,
    action: 'Deposit',
    amountLine: null,
    submitTitles: { sign: 'Confirm', pending: 'Pending' },
    getApprovalLine: () => null,
    success: { title: 'Done' },
    ...args,
  });

beforeEach(() => {
  Object.assign(state, {
    isAA: false,
    chainId: CHAIN_ID,
    walletAccount: ACCOUNT,
    allowance: 0n,
    callError: undefined,
    failingCalls: undefined,
    callCount: 0,
    sent: [],
    batches: [],
    receipt: undefined,
    batchReceipt: undefined,
    batchTxHash: undefined,
  });
  state.toast.mockClear();
  state.recordTransaction.mockClear();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('useSendLendPlan', () => {
  it('sends the approval, then the call, with a padded gas limit', async () => {
    const { isSuccess } = await send();

    expect(isSuccess).toBe(true);
    expect(state.sent.map(({ to }) => to)).toEqual([TOKEN, VAULT]);
    // 100_000 * 1.05 + 120_000, rounded up to the thousand
    expect(state.sent[1].gas).toBe(225_999n);
  });

  it('hands a batch to the pending rows by its hash', async () => {
    state.isAA = true;
    state.batchTxHash = '0xbb';

    await send();

    expect(state.recordTransaction).toHaveBeenCalledTimes(1);
    expect(state.recordTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ txHash: '0xbb', receipt: undefined }),
    );
  });

  it('hands a mined transaction to the pending rows with the receipt it was mined with', async () => {
    state.allowance = 5n;
    state.receipt = { status: 'success', transactionHash: '0xaa' };

    await send();

    expect(state.recordTransaction).toHaveBeenCalledTimes(1);
    expect(state.recordTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        chainId: CHAIN_ID,
        account: ACCOUNT,
        txHash: '0xaa',
        receipt: state.receipt,
      }),
    );
  });

  it('builds the success screen from the logs of the mined call', async () => {
    const logs = [{ address: VAULT }];
    state.allowance = 5n;
    state.receipt = { status: 'success', transactionHash: '0xaa', logs };
    const success = vi.fn(() => ({ title: 'Done' }));

    await send({ success });

    expect(success).toHaveBeenCalledWith(logs);
  });

  it('reads the receipt of a batch for the success screen', async () => {
    const logs = [{ address: VAULT }];
    state.isAA = true;
    state.batchTxHash = '0xbb';
    state.batchReceipt = { logs };
    const success = vi.fn(() => ({ title: 'Done' }));

    await send({ success });

    expect(success).toHaveBeenCalledWith(logs);
    const [{ txHash, receipt }] = state.recordTransaction.mock.calls[0];
    expect(txHash).toBe('0xbb');
    await expect(receipt).resolves.toBe(state.batchReceipt);
  });

  it('builds the success screen without logs when they cannot be read', async () => {
    state.allowance = 5n;
    state.receipt = {
      status: 'success',
      transactionHash: '0xaa',
      logs: [{ address: VAULT }],
    };
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const success = vi.fn((logs?: object) => {
      if (logs) throw new Error('unknown log');
      return { title: 'Done' };
    });

    const { isSuccess } = await send({ success });

    expect(isSuccess).toBe(true);
    expect(success).toHaveBeenLastCalledWith(undefined);
  });

  it('shows the success screen without logs when the receipt of a batch is not read', async () => {
    state.isAA = true;
    state.batchTxHash = '0xbb';
    const success = vi.fn(() => ({ title: 'Done' }));

    const { isSuccess } = await send({ success });

    expect(isSuccess).toBe(true);
    expect(success).toHaveBeenCalledWith(undefined);
  });

  it('records nothing for a transaction that reported no hash', async () => {
    await send();

    expect(state.recordTransaction).not.toHaveBeenCalled();
  });

  it('skips an approval the account already has', async () => {
    state.allowance = 5n;
    await send();

    expect(state.sent.map(({ to }) => to)).toEqual([VAULT]);
  });

  it('sends nothing on another chain than the one of the plan', async () => {
    state.chainId = 17000;
    const { isSuccess } = await send();

    expect(isSuccess).toBe(false);
    expect(state.sent).toEqual([]);
    expect(state.toast).toHaveBeenCalled();
  });

  it('sends nothing for a plan of another account', async () => {
    const { isSuccess } = await send({ account: OTHER_ACCOUNT });

    expect(isSuccess).toBe(false);
    expect(state.sent).toEqual([]);
  });

  it('sends nothing when the wallet account is not the one of the plan', async () => {
    state.walletAccount = OTHER_ACCOUNT;
    const { isSuccess } = await send();

    expect(isSuccess).toBe(false);
    expect(state.sent).toEqual([]);
  });

  it('runs the check of the flow before any approval is sent', async () => {
    const checkBeforeSubmit = vi.fn().mockRejectedValue(new Error('stop'));
    const { isSuccess } = await send({ checkBeforeSubmit });

    expect(isSuccess).toBe(false);
    expect(state.sent).toEqual([]);
  });

  it('stops before the wallet when the call would revert', async () => {
    state.allowance = 5n;
    state.callError = new ExecutionRevertedError({});
    const { isSuccess } = await send();

    expect(isSuccess).toBe(false);
    expect(state.sent).toEqual([]);
  });

  it('checks a revert once more after a step of the flow was sent', async () => {
    vi.useFakeTimers();
    // the node still answers from the block before the approval
    state.callError = new ExecutionRevertedError({});
    state.failingCalls = 1;
    const sending = send();
    await vi.advanceTimersByTimeAsync(5000);
    const { isSuccess } = await sending;
    vi.useRealTimers();

    expect(isSuccess).toBe(true);
    expect(state.sent.map(({ to }) => to)).toEqual([TOKEN, VAULT]);
    expect(state.callCount).toBe(2);
  });

  it('does not wait for a second check when no step was sent', async () => {
    state.allowance = 5n;
    state.callError = new ExecutionRevertedError({});
    await send();

    expect(state.callCount).toBe(1);
  });

  it('builds the plan inside the run and shows a failure to build it', async () => {
    const { isSuccess } = await send({
      plan: async () => {
        throw new Error('the read failed');
      },
    });

    expect(isSuccess).toBe(false);
    expect(state.sent).toEqual([]);
    expect(state.toast).toHaveBeenCalled();
  });

  it('sends a plan that is built by a function', async () => {
    state.allowance = 5n;
    const { isSuccess } = await send({ plan: async () => plan });

    expect(isSuccess).toBe(true);
    expect(state.sent.map(({ to }) => to)).toEqual([VAULT]);
  });

  it('runs the check of the flow for a batch with an approval', async () => {
    state.isAA = true;
    const checkBeforeSubmit = vi.fn().mockResolvedValue(undefined);
    await send({ checkBeforeSubmit });

    expect(state.batches).toHaveLength(1);
    expect(state.batches[0].map(({ to }) => to)).toEqual([TOKEN, VAULT]);
    // once before the reads, once when the batch is built
    expect(checkBeforeSubmit).toHaveBeenCalledTimes(2);
  });

  it('builds no batch when the call alone would revert', async () => {
    state.isAA = true;
    state.allowance = 5n;
    state.callError = new ExecutionRevertedError({});
    const { isSuccess } = await send();

    expect(isSuccess).toBe(false);
    expect(state.batches).toEqual([]);
  });
});
