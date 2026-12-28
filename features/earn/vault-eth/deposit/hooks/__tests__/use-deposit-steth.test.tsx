import { isValidElement, type ReactElement } from 'react';
import { decodeFunctionData, getAddress, type Address, type Hash } from 'viem';

import { ErrorMessage } from 'utils/getErrorMessage';
import { generalErrorTexts } from 'shared/error-texts';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { TOKENS } from 'consts/tokens';
import {
  aaSendCalls,
  expectOrdered,
  legacyPerformTransaction,
  renderHook,
  sentAACalls,
  type PerformTransactionProps,
} from 'shared/test-utils/tx-test-utils';
import {
  DEPOSIT_QUEUE_ABI,
  SYNC_DEPOSIT_QUEUE_ABI,
} from 'modules/mellow-meta-vaults/abi';
import { COLLECTOR_CONFIG } from 'modules/mellow-meta-vaults/consts';

import type { TxFlowArgs } from 'modules/web3/tx-flow/types';
import type { CollectorContract } from 'modules/mellow-meta-vaults/types/contracts';
import type { VaultQuote } from 'modules/mellow-meta-vaults/utils/quote';
import type { TransactionModalContent } from 'shared/transaction-stage-modal';

// Referenced from the hoisted mock factories, so hoisted with them
const { ACCOUNT, REFERRAL, WSTETH, ERC20_ABI } = vi.hoisted(() => ({
  ACCOUNT: '0x00000000000000000000000000000000000000aa' as const,
  REFERRAL: '0x00000000000000000000000000000000000000bb' as const,
  WSTETH: '0x00000000000000000000000000000000000000e3' as const,
  // The slice of Erc20AllowanceAbi the hook uses, see use-deposit.test
  ERC20_ABI: [
    {
      inputs: [
        { name: 'owner', type: 'address' },
        { name: 'spender', type: 'address' },
      ],
      name: 'allowance',
      outputs: [{ name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { name: 'spender', type: 'address' },
        { name: 'amount', type: 'uint256' },
      ],
      name: 'approve',
      outputs: [{ name: '', type: 'bool' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
  ] as const,
}));
const SYNC_QUEUE: Address = '0x00000000000000000000000000000000000000c1';
const ASYNC_QUEUE: Address = '0x00000000000000000000000000000000000000c2';
const STETH_APPROVE_TO: Address = '0x00000000000000000000000000000000000000d1';
const TX_HASH: Hash =
  '0x1111111111111111111111111111111111111111111111111111111111111111';
const CALL_ID = '0xcall';
const AMOUNT = 10n * 10n ** 18n;
// the wstETH the stETH amount wraps to
const WSTETH_AMOUNT = 8n * 10n ** 18n;
const SHARES = 9n * 10n ** 18n;
// the quote the form displays for WSTETH_AMOUNT
const SHOWN_QUOTE: VaultQuote = { amountIn: WSTETH_AMOUNT, amountOut: SHARES };

const state = vi.hoisted(() => ({
  isAA: false,
  stethAllowance: 0n,
  wstethAllowance: 0n,
  penaltyD6: 0n,
  freshShares: 0n,
  performTransaction: vi.fn(),
  sendAACalls: vi.fn(),
  walletClient: { writeContract: vi.fn() },
  dispatch: vi.fn(),
  trackMatomoEvent: vi.fn(),
  invalidateQueries: vi.fn(),
  queues: {} as Record<'sync' | 'async', ReturnType<typeof createQueue>>,
}));

// A queue the contract getters hand out
const createQueue = (address: Address, abi: unknown) => ({
  address,
  abi,
  read: {
    syncDepositParams: vi.fn(async () => [state.penaltyD6, 115_200] as const),
  },
  estimateGas: { deposit: vi.fn(async () => 200_000n) },
  write: { deposit: vi.fn(async () => TX_HASH) },
});

// The SDK's wrap module: its senders go through the same staged
// performTransaction as every other legacy step
const sdkSend = () =>
  vi.fn(async ({ callback }: Pick<PerformTransactionProps, 'callback'>) =>
    state.performTransaction({
      account: { address: ACCOUNT },
      callback,
      getGasLimit: async () => 50_000n,
      sendTransaction: async () => TX_HASH,
    }),
  );
const wrap = {
  convertStethToWsteth: vi.fn(async () => WSTETH_AMOUNT),
  getStethForWrapAllowance: vi.fn(async () => state.stethAllowance),
  approveStethForWrapPopulateTx: vi.fn(async () => ({
    to: STETH_APPROVE_TO,
    data: '0xa1',
  })),
  wrapStethPopulateTx: vi.fn(async () => ({
    to: WSTETH,
    data: '0xa2',
  })),
  approveStethForWrap: sdkSend(),
  wrapSteth: sdkSend(),
};

vi.mock('modules/web3', async (importOriginal) => {
  const actual = await importOriginal<typeof import('modules/web3')>();
  const errors = await import('modules/web3/utils');
  const context = await import('modules/web3/tx-flow/context');
  return {
    ...actual,
    ...errors,
    ...context,
    Erc20AllowanceAbi: ERC20_ABI,
    SendCallsError: class SendCallsError extends Error {},
    applyRoundUpTxParameter: (value: bigint) => value,
  };
});
vi.mock('shared/transaction-stage-modal', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('shared/transaction-stage-modal')>();
  const { runTxFlow } = await import('modules/web3/tx-flow/run-tx-flow');
  const publicClient = {
    readContract: async ({ functionName }: { functionName: string }) => {
      if (functionName === 'allowance') return state.wstethAllowance;
      throw new Error(`unexpected read: ${functionName}`);
    },
    estimateContractGas: async () => 60_000n,
    getTransactionReceipt: async () => ({ logs: [] }),
  };
  // built per call: `wrap` is defined after the mock factories run
  const tools = () => ({
    account: ACCOUNT,
    txFlow: (args: TxFlowArgs) =>
      runTxFlow(args, {
        isAA: state.isAA,
        address: ACCOUNT,
        validateAddress: async () => true,
        sendAACalls: state.sendAACalls,
        isCurrent: () => true,
      }),
    lidoSDK: {
      core: {
        chainId: 1,
        publicClient,
        walletClient: state.walletClient,
        performTransaction: state.performTransaction,
      },
      wrap,
    },
    wagmiConfig: {},
    dispatchTransactionModal: state.dispatch,
    dispatchAsyncModal: vi.fn(),
    startTransactionRun: () => () => undefined,
  });
  return { ...actual, useTxSubmitTools: tools };
});
vi.mock('wagmi/actions', () => ({ getConnection: () => ({ chainId: 1 }) }));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: () => ({ invalidateQueries: state.invalidateQueries }),
}));
// The module's pure parts, without the hooks barrel and what it pulls in
vi.mock('modules/mellow-meta-vaults', async () => ({
  ...(await import('modules/mellow-meta-vaults/utils/quote')),
  ...(await import('modules/mellow-meta-vaults/utils/deposit-route')),
  ...(await import('modules/mellow-meta-vaults/utils/read-deposited-shares')),
  ...(await import('modules/mellow-meta-vaults/hooks/deposit-modal-stages')),
  getVaultRefetchScope: () => [],
}));
vi.mock('features/earn/vault-eth/contracts', () => ({
  getSyncDepositQueueWritableContract: () => state.queues.sync,
  getLegacyAsyncDepositQueueWritableContract: () => state.queues.async,
}));
vi.mock('features/earn/vault-eth/consts', () => ({
  ETH_VAULT_TOKEN_SYMBOL: 'strETH',
}));
vi.mock('config/networks/token-address', () => ({
  getTokenAddress: () => WSTETH,
}));
vi.mock('utils/get-referral-address', () => ({
  getReferralAddress: async () => REFERRAL,
}));
vi.mock('utils/track-matomo-event', () => ({
  trackMatomoEvent: state.trackMatomoEvent,
}));

import { web3Keys } from 'modules/web3/query-keys';

import { useEthVaultDepositSteth } from '../use-deposit-steth';

const collector = {
  read: {
    // shares in proportion to the amount it is asked about: a penalised
    // amount quotes fewer
    getDepositParams: vi.fn(async ([, amount]: readonly [unknown, bigint]) => ({
      shares: (amount * state.freshShares) / WSTETH_AMOUNT,
    })),
  },
};
const onRetry = vi.fn();
const refetchQuote = vi.fn();

type DepositOptions = {
  shownQuote?: VaultQuote;
};

const deposit = ({ shownQuote }: DepositOptions = {}) =>
  renderHook(() =>
    useEthVaultDepositSteth({
      collector: collector as unknown as CollectorContract,
      shownQuote,
      refetchQuote,
      onRetry,
    }),
  ).deposit({ amount: AMOUNT, referral: REFERRAL });

type DispatchedAction = TransactionModalContent & { type: string };

const actions = () =>
  state.dispatch.mock.calls.map(([action]) => action as DispatchedAction);
// [type, title] of every modal stage, in order
const stages = () =>
  actions().map((action) => [action.type, action.title as string]);
const lastAction = () => actions().at(-1);
const errorActions = () => actions().filter(({ type }) => type === 'error');
const types = () => actions().map(({ type }) => type);
// the amount line of a stage
const amountLine = (action: DispatchedAction | undefined) =>
  (action?.subTitle as ReactElement<{ amount: bigint; symbol: string }>).props;
// the onClick of the Try again button, undefined without one
const retryOf = (action: DispatchedAction | undefined) =>
  isValidElement(action?.bottomCTA)
    ? (action.bottomCTA as ReactElement<{ onClick: () => void }>).props.onClick
    : undefined;

const SIGN_STETH_APPROVE = ['loading', 'Confirm unlocking'];
const PENDING_STETH_APPROVE = ['loading', 'Unlocking in progress'];
const SIGN_WRAP = ['loading', 'Confirm wrapping'];
const PENDING_WRAP = ['loading', 'Wrapping in progress'];
const SIGN_DEPOSIT = ['loading', 'Confirm deposit'];
const PENDING_DEPOSIT = ['loading', 'Deposit in progress'];
const SUCCESS = ['success', 'Deposit successful'];

const wstethApproveWrite = (spender: Address = SYNC_QUEUE) =>
  expect.objectContaining({
    address: WSTETH,
    functionName: 'approve',
    args: [spender, WSTETH_AMOUNT],
  });

const consoleErrorSpy = vi
  .spyOn(console, 'error')
  .mockImplementation(() => undefined);

beforeEach(() => {
  vi.clearAllMocks();
  state.isAA = false;
  state.stethAllowance = 0n;
  state.wstethAllowance = 0n;
  state.penaltyD6 = 0n;
  state.freshShares = SHARES;
  state.queues = {
    sync: createQueue(SYNC_QUEUE, SYNC_DEPOSIT_QUEUE_ABI),
    async: createQueue(ASYNC_QUEUE, DEPOSIT_QUEUE_ABI),
  };
  state.performTransaction.mockImplementation(legacyPerformTransaction());
  state.walletClient.writeContract.mockImplementation(async () => TX_HASH);
});
afterAll(() => {
  consoleErrorSpy.mockRestore();
});

describe('useEthVaultDepositSteth', () => {
  describe('legacy signing', () => {
    it('approves stETH, wraps, approves wstETH and deposits, in order', async () => {
      await expect(deposit({ shownQuote: SHOWN_QUOTE })).resolves.toBe(true);

      // the quote is checked before the first step and again right before
      // the deposit
      expectOrdered(
        collector.read.getDepositParams,
        wrap.approveStethForWrap,
        wrap.wrapSteth,
        state.walletClient.writeContract,
        state.queues.sync.write.deposit,
      );
      expect(collector.read.getDepositParams).toHaveBeenCalledTimes(2);
      const [, lastQuoteOrder] =
        collector.read.getDepositParams.mock.invocationCallOrder;
      expect(lastQuoteOrder).toBeGreaterThan(
        state.walletClient.writeContract.mock.invocationCallOrder[0] ?? 0,
      );
      expect(lastQuoteOrder).toBeLessThan(
        state.queues.sync.write.deposit.mock.invocationCallOrder[0] ?? 0,
      );
      expect(wrap.approveStethForWrap).toHaveBeenCalledWith(
        expect.objectContaining({ value: AMOUNT }),
      );
      expect(state.walletClient.writeContract).toHaveBeenCalledWith(
        wstethApproveWrite(),
      );
      expect(state.queues.sync.write.deposit).toHaveBeenCalledWith(
        [WSTETH_AMOUNT, REFERRAL, []],
        expect.anything(),
      );
      expect(collector.read.getDepositParams).toHaveBeenCalledWith([
        SYNC_QUEUE,
        WSTETH_AMOUNT,
        ACCOUNT,
        COLLECTOR_CONFIG,
      ]);
      expect(stages()).toEqual([
        SIGN_STETH_APPROVE,
        PENDING_STETH_APPROVE,
        SIGN_WRAP,
        PENDING_WRAP,
        ['loading', 'Confirm unlocking'],
        ['loading', 'Unlocking in progress'],
        SIGN_DEPOSIT,
        PENDING_DEPOSIT,
        SUCCESS,
      ]);
      // the stETH steps show the stETH amount, the later ones the wstETH
      expect(amountLine(actions()[2])).toMatchObject({ amount: AMOUNT });
      expect(amountLine(actions()[4])).toMatchObject({
        amount: WSTETH_AMOUNT,
      });
      expect(amountLine(actions()[6])).toMatchObject({
        amount: WSTETH_AMOUNT,
      });
      expect(errorActions()).toHaveLength(0);
    });

    it('skips the approvals when the allowances cover the amounts', async () => {
      state.stethAllowance = AMOUNT;
      state.wstethAllowance = WSTETH_AMOUNT;

      await expect(deposit()).resolves.toBe(true);

      expect(wrap.approveStethForWrap).not.toHaveBeenCalled();
      expect(state.walletClient.writeContract).not.toHaveBeenCalled();
      expect(wrap.wrapSteth).toHaveBeenCalledTimes(1);
      expect(state.queues.sync.write.deposit).toHaveBeenCalledTimes(1);
      expect(stages()).toEqual([
        SIGN_WRAP,
        PENDING_WRAP,
        SIGN_DEPOSIT,
        PENDING_DEPOSIT,
        SUCCESS,
      ]);
    });

    it('deposits through the sync queue while it charges a penalty: no async fallback', async () => {
      state.penaltyD6 = 1_000n;
      const shownQuote = {
        amountIn: WSTETH_AMOUNT,
        amountOut: (SHARES * 999_000n) / 1_000_000n,
      };

      await expect(deposit({ shownQuote })).resolves.toBe(true);

      expect(state.queues.sync.write.deposit).toHaveBeenCalledTimes(1);
      expect(state.queues.async.write.deposit).not.toHaveBeenCalled();
    });

    it.each([
      ['no quote', undefined],
      [
        'a quote for another amount',
        { amountIn: WSTETH_AMOUNT + 1n, amountOut: SHARES },
      ],
    ])(
      'stops before the wrap at any penalty with %s displayed',
      async (_name, shownQuote) => {
        state.penaltyD6 = 1n;

        await expect(deposit({ shownQuote })).resolves.toBe(false);

        expect(state.performTransaction).not.toHaveBeenCalled();
        expect(state.queues.sync.write.deposit).not.toHaveBeenCalled();
        // the next quote is for the wstETH of the current rate
        expect(state.invalidateQueries).toHaveBeenCalledWith({
          queryKey: web3Keys.wrap.wstethBySteth.all,
        });
      },
    );

    it('stops before the approval and the wrap when a penalty was set since the form quoted', async () => {
      state.penaltyD6 = 1_000n;

      await expect(deposit({ shownQuote: SHOWN_QUOTE })).resolves.toBe(false);

      expect(state.performTransaction).not.toHaveBeenCalled();
      expect(state.queues.sync.write.deposit).not.toHaveBeenCalled();
      expect(collector.read.getDepositParams).toHaveBeenCalledWith(
        expect.arrayContaining([(WSTETH_AMOUNT * 999_000n) / 1_000_000n]),
      );
      expect(lastAction()).toMatchObject({
        type: 'error',
        description: generalErrorTexts.modal.quoteChanged(),
      });
    });

    it('reports the funds as wrapped when the wrap settles but its confirmation read fails', async () => {
      state.stethAllowance = AMOUNT;
      state.performTransaction.mockImplementation(
        legacyPerformTransaction('unconfirmed'),
      );

      await expect(deposit()).resolves.toBe(false);

      expect(state.queues.sync.write.deposit).not.toHaveBeenCalled();
      expect(errorActions()).toHaveLength(1);
      // a retry of a stETH deposit would wrap again
      expect(lastAction()).toMatchObject({
        type: 'error',
        title: 'Deposit failed',
        description: ErrorMessage.DEPOSIT_WRAPPED_INTERRUPTED,
      });
      expect(retryOf(lastAction())).toBeUndefined();
      expect(types()).not.toContain('success');
    });

    it('reports an unfinished deposit when only the stETH approval settles', async () => {
      state.performTransaction.mockImplementation(
        legacyPerformTransaction('unconfirmed'),
      );

      await expect(deposit()).resolves.toBe(false);

      expect(wrap.wrapSteth).not.toHaveBeenCalled();
      expect(lastAction()).toMatchObject({
        type: 'error',
        title: 'Deposit failed',
        description: ErrorMessage.DEPOSIT_INTERRUPTED,
      });
      expect(retryOf(lastAction())).toBe(onRetry);
      expect(types()).not.toContain('success');
    });

    it('reports the funds as wrapped when the wstETH approval is rejected', async () => {
      state.stethAllowance = AMOUNT;
      state.performTransaction.mockImplementation(
        legacyPerformTransaction('success', 'rejected'),
      );

      await expect(deposit()).resolves.toBe(false);

      expect(state.queues.sync.write.deposit).not.toHaveBeenCalled();
      expect(lastAction()).toMatchObject({
        type: 'error',
        description: ErrorMessage.DEPOSIT_WRAPPED_INTERRUPTED,
      });
      expect(retryOf(lastAction())).toBeUndefined();
    });

    it('stops at a rejected wrap and offers a retry', async () => {
      state.stethAllowance = AMOUNT;
      state.performTransaction.mockImplementation(
        legacyPerformTransaction('rejected'),
      );

      await expect(deposit()).resolves.toBe(false);

      expect(lastAction()).toMatchObject({
        type: 'error',
        title: 'Deposit rejected',
        description: generalErrorTexts.modal.txRejected(),
      });
      expect(retryOf(lastAction())).toBe(onRetry);
    });

    it('stops before any step when the quote is already worse than the displayed one', async () => {
      state.freshShares = SHARES - 1n;

      await expect(deposit({ shownQuote: SHOWN_QUOTE })).resolves.toBe(false);

      expect(wrap.approveStethForWrap).not.toHaveBeenCalled();
      expect(wrap.wrapSteth).not.toHaveBeenCalled();
      expect(state.performTransaction).not.toHaveBeenCalled();
      expect(collector.read.getDepositParams).toHaveBeenCalledTimes(1);
      expect(refetchQuote).toHaveBeenCalledTimes(1);
      expect(errorActions()).toHaveLength(1);
      expect(lastAction()).toMatchObject({
        type: 'error',
        title: 'Deposit failed',
        description: generalErrorTexts.modal.quoteChanged(),
      });
      // the form shows the new quote first: no retry from the modal
      expect(retryOf(lastAction())).toBeUndefined();
    });

    it('stops before the deposit when the quote turns worse after the wrap', async () => {
      state.stethAllowance = AMOUNT;
      state.wstethAllowance = WSTETH_AMOUNT;
      // the check before the first step passes, the one before the deposit not
      collector.read.getDepositParams.mockImplementationOnce(async () => ({
        shares: SHARES,
      }));
      state.freshShares = SHARES - 1n;

      await expect(deposit({ shownQuote: SHOWN_QUOTE })).resolves.toBe(false);

      expect(wrap.wrapSteth).toHaveBeenCalledTimes(1);
      expect(collector.read.getDepositParams).toHaveBeenCalledTimes(2);
      expect(state.queues.sync.write.deposit).not.toHaveBeenCalled();
      expect(refetchQuote).toHaveBeenCalledTimes(1);
      // the wrap landed: the user learns where the funds are
      expect(lastAction()).toMatchObject({
        type: 'error',
        title: 'Deposit failed',
        description: ErrorMessage.DEPOSIT_WRAPPED_INTERRUPTED,
      });
      expect(retryOf(lastAction())).toBeUndefined();
    });

    it('reports the funds as wrapped, with no retry, when the deposit reverts after the wrap', async () => {
      state.stethAllowance = AMOUNT;
      state.wstethAllowance = WSTETH_AMOUNT;
      state.performTransaction.mockImplementation(
        legacyPerformTransaction('success', 'reverted'),
      );
      await expect(deposit({ shownQuote: SHOWN_QUOTE })).resolves.toBe(false);

      expect(state.queues.sync.write.deposit).toHaveBeenCalledTimes(1);
      expect(errorActions()).toHaveLength(1);
      expect(lastAction()).toMatchObject({
        type: 'error',
        title: 'Deposit failed',
        description: ErrorMessage.DEPOSIT_WRAPPED_INTERRUPTED,
      });
      expect(retryOf(lastAction())).toBeUndefined();
      expect(types()).not.toContain('success');
    });

    it('keeps the unread outcome of a sent deposit, which may have landed', async () => {
      state.stethAllowance = AMOUNT;
      state.wstethAllowance = WSTETH_AMOUNT;
      state.performTransaction.mockImplementation(
        legacyPerformTransaction('success', 'unlocated'),
      );

      await expect(deposit({ shownQuote: SHOWN_QUOTE })).resolves.toBe(false);

      expect(errorActions()).toHaveLength(1);
      // not the wrapped-funds copy: the deposit may have landed
      expect(lastAction()?.description).not.toBe(
        ErrorMessage.DEPOSIT_WRAPPED_INTERRUPTED,
      );
      expect(types()).not.toContain('success');
    });

    it('keeps the settled outcome of a deposit whose follow-up read fails', async () => {
      state.stethAllowance = AMOUNT;
      state.wstethAllowance = WSTETH_AMOUNT;
      state.performTransaction.mockImplementation(
        legacyPerformTransaction('success', 'unconfirmed'),
      );

      await expect(deposit({ shownQuote: SHOWN_QUOTE })).resolves.toBe(true);

      // the deposit landed: a success stage that carries the read error
      expect(lastAction()).toMatchObject({ type: 'success' });
      expect(errorActions()).toHaveLength(0);
    });
  });

  describe('analytics', () => {
    it('tracks the start and, on success, the finish of a deposit', async () => {
      await deposit();

      expect(state.trackMatomoEvent).toHaveBeenNthCalledWith(
        1,
        MATOMO_EARN_EVENTS_TYPES.earnEthDepositingStart,
        { chainId: 1, token: TOKENS.steth },
      );
      expect(state.trackMatomoEvent).toHaveBeenCalledWith(
        MATOMO_EARN_EVENTS_TYPES.earnEthDepositingFinish,
        expect.objectContaining({ chainId: 1, token: TOKENS.steth }),
      );
    });

    it('tracks no finish for a failed deposit', async () => {
      state.performTransaction.mockImplementation(
        legacyPerformTransaction('rejected'),
      );

      await deposit();

      expect(state.trackMatomoEvent).not.toHaveBeenCalledWith(
        MATOMO_EARN_EVENTS_TYPES.earnEthDepositingFinish,
        expect.anything(),
      );
    });
  });

  describe('EIP-5792 signing', () => {
    beforeEach(() => {
      state.isAA = true;
    });

    it('batches every step and reports as one deposit', async () => {
      const sendCalls = aaSendCalls({ callId: CALL_ID, txHash: TX_HASH });
      state.sendAACalls.mockImplementation(sendCalls);

      await expect(deposit({ shownQuote: SHOWN_QUOTE })).resolves.toBe(true);

      expect(state.performTransaction).not.toHaveBeenCalled();
      const calls = sentAACalls(sendCalls);
      expect(calls.map((call) => call.to)).toEqual([
        STETH_APPROVE_TO,
        WSTETH,
        WSTETH,
        SYNC_QUEUE,
      ]);
      const decoded = decodeFunctionData({
        abi: SYNC_DEPOSIT_QUEUE_ABI,
        data: calls[3]?.data as Hash,
      });
      expect(decoded.args).toEqual([WSTETH_AMOUNT, getAddress(REFERRAL), []]);
      // one batch, one signature: shown as the deposit, no wrap stage
      expect(stages()).toEqual([SIGN_DEPOSIT, PENDING_DEPOSIT, SUCCESS]);
      expect(amountLine(actions()[0])).toMatchObject({
        amount: WSTETH_AMOUNT,
      });
    });

    it('sends no batch when the fresh quote is worse than the displayed one', async () => {
      state.sendAACalls.mockImplementation(
        aaSendCalls({ callId: CALL_ID, txHash: TX_HASH }),
      );
      state.freshShares = SHARES - 1n;

      await expect(deposit({ shownQuote: SHOWN_QUOTE })).resolves.toBe(false);

      expect(state.sendAACalls).not.toHaveBeenCalled();
      expect(refetchQuote).toHaveBeenCalledTimes(1);
      expect(lastAction()).toMatchObject({
        type: 'error',
        description: generalErrorTexts.modal.quoteChanged(),
      });
    });
  });
});
