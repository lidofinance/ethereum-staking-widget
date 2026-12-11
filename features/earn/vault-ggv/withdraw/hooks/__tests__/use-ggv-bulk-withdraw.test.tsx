import { type ReactElement } from 'react';
import { decodeFunctionData, getAddress, type Hash } from 'viem';

import {
  aaSendCalls,
  legacyPerformTransaction,
  renderHook,
  sentAACalls,
} from 'shared/test-utils/tx-test-utils';

import { GGV_TELLER_ABI } from '../../../contracts/abi/teller-abi';

import type { TxFlowArgs } from 'modules/web3/tx-flow/types';
import type { TransactionModalContent } from 'shared/transaction-stage-modal';

// Referenced from the hoisted mock factories, so hoisted with them
const { ACCOUNT, TELLER, WETH } = vi.hoisted(() => ({
  ACCOUNT: '0x00000000000000000000000000000000000000aa' as const,
  TELLER: '0x4C74ccA483A278Bcb90Aea3f8F565e56202D82B2' as const,
  WETH: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2' as const,
}));
const TX_HASH: Hash =
  '0x1111111111111111111111111111111111111111111111111111111111111111';
const CALL_ID = '0xcall';

// Values from a mainnet fork run: 1 GG paid RATE wei of WETH
const AMOUNT = 10n ** 18n;
const RATE = 1012681482084742508n;
const WILL_RECEIVE = RATE;
const MIN_ASSETS = 1011668800602657765n;

const state = vi.hoisted(() => ({
  isAA: false,
  // Mirrors the operation counter of useTxFlow
  operation: 0,
  sdk: undefined as { core: unknown } | undefined,
  sendAACalls: vi.fn(),
  getRate: vi.fn(),
  readWethBalance: vi.fn(),
  teller: {
    estimateGas: { bulkWithdraw: vi.fn() },
    write: { bulkWithdraw: vi.fn() },
  },
  dispatch: vi.fn(),
  successContent: vi.fn(),
}));

vi.mock('modules/web3', async (importOriginal) => {
  const actual = await importOriginal<typeof import('modules/web3')>();
  const errors = await import('modules/web3/utils');
  const context = await import('modules/web3/tx-flow/context');
  return { ...actual, ...errors, ...context };
});
vi.mock('shared/transaction-stage-modal', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('shared/transaction-stage-modal')>();
  const { runTxFlow } = await import('modules/web3/tx-flow/run-tx-flow');
  return {
    ...actual,
    useTxSubmitTools: () => ({
      account: ACCOUNT,
      txFlow: <TData,>(args: TxFlowArgs<TData>) => {
        const operation = ++state.operation;
        return runTxFlow(args, {
          isAA: state.isAA,
          address: ACCOUNT,
          validateAddress: async () => true,
          sendAACalls: state.sendAACalls,
          isCurrent: () => state.operation === operation,
        });
      },
      lidoSDK: state.sdk,
      wagmiConfig: {},
      dispatchTransactionModal: state.dispatch,
      dispatchAsyncModal: vi.fn(),
      startTransactionRun: () => () => undefined,
    }),
  };
});
vi.mock('wagmi/actions', () => ({ getConnection: () => ({ chainId: 1 }) }));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock('config/networks/token-address', () => ({
  getTokenAddress: () => WETH,
}));
vi.mock('utils/track-matomo-event', () => ({ trackMatomoEvent: vi.fn() }));
vi.mock('../../../contracts', async () => {
  const abi = await import('../../../contracts/abi/teller-abi');
  return {
    getGGVTellerWritableContract: () => ({
      address: TELLER,
      abi: abi.GGV_TELLER_ABI,
      ...state.teller,
    }),
    getGGVAccountantContract: () => ({
      read: { getRateInQuoteSafe: state.getRate },
    }),
    getGGVVaultContract: () => ({ read: { decimals: async () => 18 } }),
  };
});
// Records the amounts the success screen gets
vi.mock('../ggv-bulk-withdraw-modal-stages', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../ggv-bulk-withdraw-modal-stages')>();
  return {
    ...actual,
    ggvWithdrawSuccessContent: (amount: bigint, received?: bigint) => {
      state.successContent(amount, received);
      return actual.ggvWithdrawSuccessContent(amount, received);
    },
  };
});

import { useGGVBulkWithdraw } from '../use-ggv-bulk-withdraw';

const EXPECTED_ARGS = [WETH, AMOUNT, MIN_ASSETS, ACCOUNT];

const createSdk = (
  performTransaction: ReturnType<typeof legacyPerformTransaction>,
) => {
  state.sdk = {
    core: {
      chainId: 1,
      publicClient: { readContract: state.readWethBalance },
      walletClient: {},
      performTransaction,
    },
  };
};

type DispatchedAction = TransactionModalContent & { type: string };

const actions = () =>
  state.dispatch.mock.calls.map(([action]) => action as DispatchedAction);
// [type, title] of every modal stage, in order
const stages = () =>
  actions().map((action) => [action.type, action.title as string]);
const errorAction = () => actions().find(({ type }) => type === 'error');
const isShown = (type: string, title: string) =>
  stages().some(([t, s]) => t === type && s === title);
// the onClick of the Try again button, undefined without one
const retryOf = (action: DispatchedAction | undefined) =>
  (action?.bottomCTA as ReactElement<{ onClick?: () => void }> | undefined)
    ?.props?.onClick;
// the tx link of the pending stage
const pendingLink = () =>
  (
    actions().find(({ title }) => title === 'Withdrawal in progress')
      ?.bottomCTA as ReactElement<{ txId: string; isAA: boolean }>
  ).props;

const SIGN = ['loading', 'You are withdrawing'];
const PENDING = ['loading', 'Withdrawal in progress'];
const SUCCESS = ['success', 'Withdrawal was successful'];

const decodeBulkWithdraw = (data: Hash) => {
  const decoded = decodeFunctionData({ abi: GGV_TELLER_ABI, data });
  expect(decoded.functionName).toBe('bulkWithdraw');
  return decoded.args;
};

const onRetry = vi.fn();

// useTxFlow increases the counter when the form unmounts
const unmountForm = () => {
  state.operation++;
};

// A rate read that resolves only when the test says so
const delayRate = () => {
  const { promise, resolve } = Promise.withResolvers<bigint>();
  state.getRate.mockReturnValue(promise);
  return resolve;
};

const withdraw = () =>
  renderHook(() => useGGVBulkWithdraw(onRetry)).withdrawGGV({
    amount: AMOUNT,
  });

const consoleErrorSpy = vi
  .spyOn(console, 'error')
  .mockImplementation(() => undefined);

// WETH of the account before and after the withdraw
const BALANCE_BEFORE = 5n * 10n ** 18n;
// The tx used the rate at execution, so it differs from the estimate
const RECEIVED = WILL_RECEIVE - 5n;

beforeEach(() => {
  vi.clearAllMocks();
  state.isAA = false;
  state.getRate.mockResolvedValue(RATE);
  state.readWethBalance
    .mockReset()
    .mockResolvedValueOnce(BALANCE_BEFORE)
    .mockResolvedValueOnce(BALANCE_BEFORE + RECEIVED);
  state.teller.estimateGas.bulkWithdraw.mockResolvedValue(100_000n);
  state.teller.write.bulkWithdraw.mockResolvedValue(TX_HASH);
});
afterAll(() => {
  consoleErrorSpy.mockRestore();
});

describe('useGGVBulkWithdraw', () => {
  describe('legacy signing', () => {
    it('sends one bulkWithdraw of WETH to the connected account', async () => {
      const performTransaction = legacyPerformTransaction('success');
      createSdk(performTransaction);

      await expect(withdraw()).resolves.toBe(true);

      // one transaction, no approve: the Teller burns shares from msg.sender
      expect(performTransaction).toHaveBeenCalledTimes(1);
      expect(state.getRate).toHaveBeenCalledWith([WETH]);
      expect(state.teller.estimateGas.bulkWithdraw).toHaveBeenCalledWith(
        EXPECTED_ARGS,
        expect.anything(),
      );
      expect(state.teller.write.bulkWithdraw).toHaveBeenCalledTimes(1);
      expect(state.teller.write.bulkWithdraw).toHaveBeenCalledWith(
        EXPECTED_ARGS,
        expect.anything(),
      );
      expect(stages()).toEqual([SIGN, PENDING, SUCCESS]);
      expect(pendingLink()).toMatchObject({ txId: TX_HASH, isAA: false });
      expect(state.successContent).toHaveBeenCalledWith(AMOUNT, RECEIVED);
    });

    it('uses the fresh rate for minimumAssets', async () => {
      createSdk(legacyPerformTransaction('success'));
      state.getRate.mockResolvedValue(2n * 10n ** 18n);

      await withdraw();

      // 2e18 minus 10 bps
      expect(state.teller.write.bulkWithdraw).toHaveBeenCalledWith(
        [WETH, AMOUNT, 1_998_000_000_000_000_000n, ACCOUNT],
        expect.anything(),
      );
    });

    it('reports a rejected signature and offers a retry', async () => {
      createSdk(legacyPerformTransaction('rejected'));

      await expect(withdraw()).resolves.toBe(false);

      expect(state.teller.write.bulkWithdraw).not.toHaveBeenCalled();
      expect(errorAction()?.title).toBe('Withdrawal rejected');
      expect(retryOf(errorAction())).toBe(onRetry);
      expect(isShown(...(SUCCESS as [string, string]))).toBe(false);
    });

    it('reports a reverted transaction without a retry', async () => {
      createSdk(legacyPerformTransaction('reverted'));

      await expect(withdraw()).resolves.toBe(false);

      // The vault state changed, e.g. no WETH left: a retry fails again
      expect(errorAction()?.title).toBe('Withdrawal failed');
      expect(retryOf(errorAction())).toBeUndefined();
      expect(isShown(...(SUCCESS as [string, string]))).toBe(false);
    });

    it('reports a gas estimate failure, e.g. UNAUTHORIZED, before signing', async () => {
      createSdk(legacyPerformTransaction('success'));
      state.teller.estimateGas.bulkWithdraw.mockRejectedValue(
        new Error('UNAUTHORIZED'),
      );

      await expect(withdraw()).resolves.toBe(false);

      expect(isShown(...(SIGN as [string, string]))).toBe(false);
      expect(state.teller.write.bulkWithdraw).not.toHaveBeenCalled();
      expect(errorAction()?.title).toBe('Withdrawal failed');
      expect(retryOf(errorAction())).toBe(onRetry);
    });

    it('sends nothing when the rate cannot be read (accountant paused)', async () => {
      const performTransaction = legacyPerformTransaction('success');
      createSdk(performTransaction);
      state.getRate.mockRejectedValue(new Error('Paused'));

      await expect(withdraw()).resolves.toBe(false);

      expect(performTransaction).not.toHaveBeenCalled();
      expect(isShown(...(SIGN as [string, string]))).toBe(false);
      expect(errorAction()?.title).toBe('Withdrawal failed');
      expect(retryOf(errorAction())).toBe(onRetry);
    });

    it('reads the WETH balance of the account for the received amount', async () => {
      createSdk(legacyPerformTransaction('success'));

      await withdraw();

      expect(state.readWethBalance).toHaveBeenCalledTimes(2);
      expect(state.readWethBalance).toHaveBeenCalledWith(
        expect.objectContaining({
          address: WETH,
          functionName: 'balanceOf',
          args: [ACCOUNT],
        }),
      );
    });

    it('withdraws and shows no amount when the first balance read fails', async () => {
      createSdk(legacyPerformTransaction('success'));
      state.readWethBalance
        .mockReset()
        .mockRejectedValueOnce(new Error('RPC error'))
        .mockResolvedValueOnce(BALANCE_BEFORE + RECEIVED);

      await expect(withdraw()).resolves.toBe(true);

      expect(state.teller.write.bulkWithdraw).toHaveBeenCalledTimes(1);
      expect(state.successContent).toHaveBeenCalledWith(AMOUNT, undefined);
    });

    it('shows no amount when the balance after the tx is not updated yet', async () => {
      createSdk(legacyPerformTransaction('success'));
      state.readWethBalance.mockReset().mockResolvedValue(BALANCE_BEFORE);

      await expect(withdraw()).resolves.toBe(true);

      expect(state.successContent).toHaveBeenCalledWith(AMOUNT, undefined);
      expect(errorAction()).toBeUndefined();
    });

    it('reports a multisig proposal without waiting for a receipt', async () => {
      createSdk(legacyPerformTransaction('multisig'));

      await expect(withdraw()).resolves.toBe(true);

      expect(stages().at(-1)).toEqual(['success', 'Withdrawal proposed']);
      expect(isShown(...(SUCCESS as [string, string]))).toBe(false);
    });
  });

  describe('AA signing', () => {
    beforeEach(() => {
      state.isAA = true;
    });

    it('sends a single bulkWithdraw call without approve', async () => {
      const performTransaction = legacyPerformTransaction('success');
      createSdk(performTransaction);
      const sendCalls = aaSendCalls({ callId: CALL_ID, txHash: TX_HASH });
      state.sendAACalls.mockImplementation(sendCalls);

      await expect(withdraw()).resolves.toBe(true);

      expect(performTransaction).not.toHaveBeenCalled();
      expect(state.teller.write.bulkWithdraw).not.toHaveBeenCalled();
      const calls = sentAACalls(sendCalls);
      expect(calls).toHaveLength(1);
      expect(calls[0]?.to).toBe(TELLER);
      expect(calls[0]?.value).toBeUndefined();
      // decoding returns checksummed addresses
      expect(decodeBulkWithdraw(calls[0]?.data as Hash)).toEqual([
        getAddress(WETH),
        AMOUNT,
        MIN_ASSETS,
        getAddress(ACCOUNT),
      ]);
      expect(pendingLink()).toMatchObject({ txId: CALL_ID, isAA: true });
      expect(state.successContent).toHaveBeenCalledWith(AMOUNT, RECEIVED);
      expect(stages().at(-1)).toEqual(SUCCESS);
    });

    it('reports a rejected batch and offers a retry', async () => {
      createSdk(legacyPerformTransaction('success'));
      state.sendAACalls.mockImplementation(
        aaSendCalls({
          callId: CALL_ID,
          txHash: TX_HASH,
          failWith: new Error('User rejected the request'),
        }),
      );

      await expect(withdraw()).resolves.toBe(false);

      expect(retryOf(errorAction())).toBe(onRetry);
      expect(isShown(...(SUCCESS as [string, string]))).toBe(false);
    });
  });
  describe('form unmount', () => {
    it('does not reach the wallet when the form unmounts during the rate read', async () => {
      const performTransaction = legacyPerformTransaction('success');
      createSdk(performTransaction);
      const resolveRate = delayRate();

      const result = withdraw();
      unmountForm();
      resolveRate(RATE);

      await expect(result).resolves.toBe(false);
      expect(performTransaction).not.toHaveBeenCalled();
      expect(state.teller.estimateGas.bulkWithdraw).not.toHaveBeenCalled();
      expect(state.teller.write.bulkWithdraw).not.toHaveBeenCalled();
      // No UI is left to show a failure
      expect(state.dispatch).not.toHaveBeenCalled();
    });

    it('does not send the AA batch when the form unmounts during the rate read', async () => {
      state.isAA = true;
      createSdk(legacyPerformTransaction('success'));
      const sendCalls = aaSendCalls({ callId: CALL_ID, txHash: TX_HASH });
      state.sendAACalls.mockImplementation(sendCalls);
      const resolveRate = delayRate();

      const result = withdraw();
      unmountForm();
      resolveRate(RATE);

      await expect(result).resolves.toBe(false);
      expect(sendCalls).not.toHaveBeenCalled();
      expect(state.dispatch).not.toHaveBeenCalled();
    });

    it('sends the withdraw when the form stays mounted during a slow read', async () => {
      const performTransaction = legacyPerformTransaction('success');
      createSdk(performTransaction);
      const resolveRate = delayRate();

      const result = withdraw();
      resolveRate(RATE);

      await expect(result).resolves.toBe(true);
      expect(state.teller.write.bulkWithdraw).toHaveBeenCalledWith(
        EXPECTED_ARGS,
        expect.anything(),
      );
    });
  });
});
