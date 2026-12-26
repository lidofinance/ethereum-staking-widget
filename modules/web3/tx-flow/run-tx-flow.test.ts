/* eslint-disable @typescript-eslint/no-deprecated -- legacy txFlow API, pending migration to prepare/callsFn/sendStep */
import type { Address, Hash, TransactionReceipt } from 'viem';
import {
  TransactionCallbackStage,
  type TransactionCallback,
} from '@lidofinance/lido-ethereum-sdk/core';

import {
  SendCallsError,
  TransactionRevertedError,
  TxSentDataUnavailableError,
  TxSettledError,
  TxStaleError,
} from '../utils/errors';
import { runTxFlow } from './run-tx-flow';
import { isStepSent, isStepSettled } from './context';
import type {
  AACall,
  LegacyTxFlowArgs,
  StepTxFlowArgs,
  TxCallbackProps,
  TxFlowDeps,
  TxStep,
} from './types';

const ADDRESS: Address = '0x0000000000000000000000000000000000000001';
const TX_HASH =
  '0x1111111111111111111111111111111111111111111111111111111111111111';
const TX_HASH_2 =
  '0x2222222222222222222222222222222222222222222222222222222222222222';
const CALL_ID = '0xcall';

const receipt = (status: 'success' | 'reverted' = 'success') =>
  ({ status, transactionHash: TX_HASH }) as unknown as TransactionReceipt;

type Stage = TxCallbackProps | (() => Promise<void> | void);

// Mirrors the SDK's `performTransaction`: stages are awaited in order, a
// throwing stage callback aborts the sequence and rejects the call, and no
// ERROR stage is ever emitted
const legacySdk =
  (...stages: Stage[]) =>
  async (callback: TransactionCallback) => {
    for (const stage of stages) {
      if (typeof stage === 'function') await stage();
      else await callback(stage as Parameters<TransactionCallback>[0]);
    }
  };

// Mirrors `useSendAACalls`: SIGN, RECEIPT (callId), DONE (txHash); any error,
// including one thrown by a stage callback, is reported as an ERROR stage and
// then rethrown. `failWith` fails before a call id is in (a rejected or
// refused batch), `lostAfterReceipt` after it (the status poll failed)
const aaSdk =
  (
    options: {
      failWith?: unknown;
      lostAfterReceipt?: unknown;
      txHash?: Hash;
    } = {},
  ) =>
  async (
    _calls: unknown,
    callback: (props: TxCallbackProps) => Promise<void>,
  ) => {
    try {
      await callback({ stage: TransactionCallbackStage.SIGN });
      if (options.failWith) throw options.failWith;
      await callback({
        stage: TransactionCallbackStage.RECEIPT,
        callId: CALL_ID,
      });
      if (options.lostAfterReceipt) throw options.lostAfterReceipt;
      await callback({
        stage: TransactionCallbackStage.DONE,
        txHash: options.txHash ?? TX_HASH,
      });
    } catch (error) {
      await callback({ stage: TransactionCallbackStage.ERROR, error });
      throw error;
    }
  };

const createCallbacks = () => ({
  onSign: vi.fn(),
  onReceipt: vi.fn(),
  onConfirmation: vi.fn(),
  onSuccess: vi.fn(),
  onFailure: vi.fn(),
});

const createDeps = (overrides: Partial<TxFlowDeps> = {}): TxFlowDeps => ({
  isAA: false,
  address: ADDRESS,
  validateAddress: vi.fn(async () => true),
  sendAACalls: vi.fn(aaSdk()),
  isCurrent: () => true,
  ...overrides,
});

const run = (args: Partial<LegacyTxFlowArgs>, deps: Partial<TxFlowDeps> = {}) =>
  runTxFlow({ sendTransaction: legacySdk(), ...args }, createDeps(deps));

const runSteps = <TData = undefined>(
  args: StepTxFlowArgs<TData>,
  deps: Partial<TxFlowDeps> = {},
) => runTxFlow<TData>(args, createDeps(deps));

const reportedError = (onFailure: ReturnType<typeof vi.fn>) =>
  onFailure.mock.calls[0]?.[0]?.error;

describe('runTxFlow', () => {
  describe('legacy transactions', () => {
    it('drives the stages and forwards the tx hash', async () => {
      const cb = createCallbacks();
      await run({
        ...cb,
        sendTransaction: legacySdk(
          { stage: TransactionCallbackStage.SIGN },
          { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
          {
            stage: TransactionCallbackStage.CONFIRMATION,
            payload: receipt(),
          },
          { stage: TransactionCallbackStage.DONE },
        ),
      });

      expect(cb.onSign).toHaveBeenCalledWith(
        expect.objectContaining({ isAA: false }),
      );
      expect(cb.onReceipt).toHaveBeenCalledWith(
        expect.objectContaining({ txHashOrCallId: TX_HASH }),
      );
      expect(cb.onConfirmation).toHaveBeenCalledTimes(1);
      expect(cb.onSuccess).toHaveBeenCalledWith(
        expect.objectContaining({ txHash: TX_HASH }),
      );
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('rejects a failure before settlement without dressing it up', async () => {
      const cb = createCallbacks();
      const rejected = new Error('User rejected the request');
      await expect(
        run({
          ...cb,
          sendTransaction: legacySdk(
            { stage: TransactionCallbackStage.SIGN },
            () => {
              throw rejected;
            },
          ),
        }),
      ).rejects.toBe(rejected);

      // The SDK emits no ERROR stage for legacy transactions and the flow
      // must not invent one before settlement: the caller handles rejection
      expect(cb.onFailure).not.toHaveBeenCalled();
      expect(cb.onSuccess).not.toHaveBeenCalled();
    });

    it('reports a failure after confirmation as settled and resolves', async () => {
      const cb = createCallbacks();
      const readError = new Error('balance read timeout');
      await expect(
        run({
          ...cb,
          sendTransaction: legacySdk(
            { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
            {
              stage: TransactionCallbackStage.CONFIRMATION,
              payload: receipt(),
            },
            () => {
              throw readError;
            },
          ),
        }),
      ).resolves.toMatchObject({ ctx: { isAA: false }, isSuccess: true });

      expect(cb.onFailure).toHaveBeenCalledTimes(1);
      const error = reportedError(cb.onFailure);
      expect(error).toBeInstanceOf(TxSettledError);
      expect(error.cause).toBe(readError);
      expect(error.txHash).toBe(TX_HASH);
      expect(cb.onSuccess).not.toHaveBeenCalled();
    });

    it('reports a failing onConfirmation as settled', async () => {
      const cb = createCallbacks();
      cb.onConfirmation.mockRejectedValue(new Error('confirmations read'));
      await expect(
        run({
          ...cb,
          sendTransaction: legacySdk(
            { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
            {
              stage: TransactionCallbackStage.CONFIRMATION,
              payload: receipt(),
            },
            { stage: TransactionCallbackStage.DONE },
          ),
        }),
      ).resolves.toMatchObject({ ctx: { isAA: false }, isSuccess: true });

      expect(cb.onFailure).toHaveBeenCalledTimes(1);
      expect(reportedError(cb.onFailure)).toBeInstanceOf(TxSettledError);
      expect(cb.onSuccess).not.toHaveBeenCalled();
    });

    it('reports a failing onSuccess once as settled and resolves', async () => {
      const cb = createCallbacks();
      cb.onSuccess.mockRejectedValue(new Error('balance refresh'));
      await expect(
        run({
          ...cb,
          sendTransaction: legacySdk(
            { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
            {
              stage: TransactionCallbackStage.CONFIRMATION,
              payload: receipt(),
            },
            { stage: TransactionCallbackStage.DONE },
          ),
        }),
      ).resolves.toMatchObject({ ctx: { isAA: false }, isSuccess: true });

      expect(cb.onFailure).toHaveBeenCalledTimes(1);
      const error = reportedError(cb.onFailure);
      expect(error).toBeInstanceOf(TxSettledError);
      expect(error.txHash).toBe(TX_HASH);
    });

    it('propagates a failing onSuccess as settled when onFailure is omitted', async () => {
      const { onFailure: _, ...cb } = createCallbacks();
      const refreshError = new Error('balance refresh');
      cb.onSuccess.mockRejectedValue(refreshError);
      const error = await run({
        ...cb,
        sendTransaction: legacySdk(
          { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
          {
            stage: TransactionCallbackStage.CONFIRMATION,
            payload: receipt(),
          },
          { stage: TransactionCallbackStage.DONE },
        ),
      }).catch((e) => e);

      // The caller's own catch must get to show "completed, data unavailable"
      expect(error).toBeInstanceOf(TxSettledError);
      expect(error.cause).toBe(refreshError);
      expect(error.txHash).toBe(TX_HASH);
    });

    it('propagates a failure before settlement as is when onFailure is omitted', async () => {
      const { onFailure: _, ...cb } = createCallbacks();
      const signError = new Error('rejected');
      cb.onSign.mockRejectedValue(signError);
      await expect(
        run({
          ...cb,
          sendTransaction: legacySdk({
            stage: TransactionCallbackStage.SIGN,
          }),
        }),
      ).rejects.toBe(signError);
    });

    it('surfaces a reverted receipt as a failure and skips success', async () => {
      const cb = createCallbacks();
      await expect(
        run({
          ...cb,
          sendTransaction: legacySdk(
            { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
            {
              stage: TransactionCallbackStage.CONFIRMATION,
              payload: receipt('reverted'),
            },
            { stage: TransactionCallbackStage.DONE },
          ),
        }),
      ).rejects.toBeInstanceOf(TransactionRevertedError);

      expect(cb.onConfirmation).not.toHaveBeenCalled();
      expect(cb.onSuccess).not.toHaveBeenCalled();
      // Not settled: the revert is a real failure, never a TxSettledError
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('reports a tx that was sent but never read back as sent, with its hash', async () => {
      const cb = createCallbacks();
      const timeout = new Error('Timed out while waiting for transaction');
      const thrown: unknown = await run({
        ...cb,
        sendTransaction: legacySdk(
          { stage: TransactionCallbackStage.SIGN },
          { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
          () => {
            throw timeout;
          },
        ),
      }).catch((error: unknown) => error);

      expect(thrown).toBeInstanceOf(TxSentDataUnavailableError);
      const error = thrown as TxSentDataUnavailableError;
      expect(error.cause).toBe(timeout);
      expect(error.txHashOrCallId).toBe(TX_HASH);
      // Not settled: the legacy caller's catch shows it, never as a success
      expect(cb.onFailure).not.toHaveBeenCalled();
      expect(cb.onSuccess).not.toHaveBeenCalled();
    });

    it('reports a receipt without a status as sent, never as a success', async () => {
      const cb = createCallbacks();
      const thrown: unknown = await run({
        ...cb,
        sendTransaction: legacySdk(
          { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
          {
            stage: TransactionCallbackStage.CONFIRMATION,
            payload: {
              transactionHash: TX_HASH,
            } as unknown as TransactionReceipt,
          },
          { stage: TransactionCallbackStage.DONE },
        ),
      }).catch((error: unknown) => error);

      expect(thrown).toBeInstanceOf(TxSentDataUnavailableError);
      expect((thrown as TxSentDataUnavailableError).txHashOrCallId).toBe(
        TX_HASH,
      );
      expect(cb.onConfirmation).not.toHaveBeenCalled();
      expect(cb.onSuccess).not.toHaveBeenCalled();
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('reports a confirmation without a receipt as sent', async () => {
      const cb = createCallbacks();
      const thrown: unknown = await run({
        ...cb,
        sendTransaction: legacySdk(
          { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
          { stage: TransactionCallbackStage.CONFIRMATION },
          { stage: TransactionCallbackStage.DONE },
        ),
      }).catch((error: unknown) => error);

      expect(thrown).toBeInstanceOf(TxSentDataUnavailableError);
      expect(cb.onConfirmation).not.toHaveBeenCalled();
      expect(cb.onSuccess).not.toHaveBeenCalled();
    });

    it('does not let a settled approval mask a failing chained deposit', async () => {
      const cb = createCallbacks();
      const depositRejected = new Error('User rejected the request');
      await expect(
        run({
          ...cb,
          sendTransaction: legacySdk(
            // approve
            { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
            {
              stage: TransactionCallbackStage.CONFIRMATION,
              payload: receipt(),
            },
            { stage: TransactionCallbackStage.DONE },
            // deposit
            { stage: TransactionCallbackStage.SIGN },
            () => {
              throw depositRejected;
            },
          ),
        }),
      ).rejects.toBe(depositRejected);

      expect(cb.onSuccess).toHaveBeenCalledTimes(1);
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('tracks the hash of each chained transaction separately', async () => {
      const cb = createCallbacks();
      await run({
        ...cb,
        sendTransaction: legacySdk(
          { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
          {
            stage: TransactionCallbackStage.CONFIRMATION,
            payload: receipt(),
          },
          { stage: TransactionCallbackStage.DONE },
          { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH_2 },
          {
            stage: TransactionCallbackStage.CONFIRMATION,
            payload: receipt(),
          },
          { stage: TransactionCallbackStage.DONE },
        ),
      });

      expect(cb.onSuccess.mock.calls.map(([args]) => args.txHash)).toEqual([
        TX_HASH,
        TX_HASH_2,
      ]);
    });

    it('falls back to sendTransaction for AA wallets without callsFn', async () => {
      const sendTransaction = vi.fn(legacySdk());
      const sendAACalls = vi.fn(aaSdk());
      await run({ sendTransaction }, { isAA: true, sendAACalls });

      expect(sendTransaction).toHaveBeenCalledTimes(1);
      expect(sendAACalls).not.toHaveBeenCalled();
    });
  });

  describe('AA transactions', () => {
    it('builds the calls, drives the stages and forwards the tx hash', async () => {
      const cb = createCallbacks();
      const calls: AACall[] = [{ to: ADDRESS }];
      const callsFn = vi.fn(async () => calls);
      const sendAACalls = vi.fn(aaSdk());
      const sendTransaction = vi.fn(legacySdk());
      await run(
        { ...cb, callsFn, sendTransaction },
        { isAA: true, sendAACalls },
      );

      expect(sendAACalls).toHaveBeenCalledWith(calls, expect.any(Function));
      expect(sendTransaction).not.toHaveBeenCalled();
      expect(cb.onSign).toHaveBeenCalledWith(
        expect.objectContaining({ isAA: true }),
      );
      expect(cb.onReceipt).toHaveBeenCalledWith(
        expect.objectContaining({ txHashOrCallId: CALL_ID }),
      );
      expect(cb.onSuccess).toHaveBeenCalledWith(
        expect.objectContaining({ txHash: TX_HASH, isAA: true }),
      );
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('rejects a failure before settlement as is, ignoring the ERROR stage', async () => {
      const cb = createCallbacks();
      const failed = new Error('Transaction failed');
      await expect(
        run(
          { ...cb, callsFn: async () => [] },
          { isAA: true, sendAACalls: aaSdk({ failWith: failed }) },
        ),
      ).rejects.toBe(failed);

      // The caller's catch handles rejection, same as for legacy transactions
      expect(cb.onFailure).not.toHaveBeenCalled();
      expect(cb.onSuccess).not.toHaveBeenCalled();
    });

    it('reports a batch that was sent but never read back as sent, with its call id', async () => {
      const cb = createCallbacks();
      const timeout = new Error('Timed out while waiting for call bundle');
      const thrown: unknown = await run(
        { ...cb, callsFn: async () => [] },
        { isAA: true, sendAACalls: aaSdk({ lostAfterReceipt: timeout }) },
      ).catch((error: unknown) => error);

      expect(thrown).toBeInstanceOf(TxSentDataUnavailableError);
      const error = thrown as TxSentDataUnavailableError;
      expect(error.cause).toBe(timeout);
      expect(error.txHashOrCallId).toBe(CALL_ID);
      expect(cb.onFailure).not.toHaveBeenCalled();
      expect(cb.onSuccess).not.toHaveBeenCalled();
    });

    it('keeps a definite batch failure reported by the wallet as a failure', async () => {
      const cb = createCallbacks();
      const failed = new SendCallsError('Transaction failed');
      await expect(
        run(
          { ...cb, callsFn: async () => [] },
          { isAA: true, sendAACalls: aaSdk({ lostAfterReceipt: failed }) },
        ),
      ).rejects.toBe(failed);
    });

    it('reports a failing onSuccess once as settled and resolves', async () => {
      const cb = createCallbacks();
      const refreshError = new Error('balance refresh');
      cb.onSuccess.mockRejectedValue(refreshError);
      await expect(
        run(
          { ...cb, callsFn: async () => [] },
          { isAA: true, sendAACalls: aaSdk() },
        ),
      ).resolves.toMatchObject({ ctx: { isAA: true }, isSuccess: true });

      // The ERROR stage the AA sender emits must not report it a second time
      expect(cb.onFailure).toHaveBeenCalledTimes(1);
      const error = reportedError(cb.onFailure);
      expect(error).toBeInstanceOf(TxSettledError);
      expect(error.cause).toBe(refreshError);
    });

    it('propagates a failing onSuccess as settled when onFailure is omitted', async () => {
      const { onFailure: _, ...cb } = createCallbacks();
      const refreshError = new Error('balance refresh');
      cb.onSuccess.mockRejectedValue(refreshError);
      const error = await run(
        { ...cb, callsFn: async () => [] },
        { isAA: true, sendAACalls: aaSdk() },
      ).catch((e) => e);

      // The ERROR stage the AA sender emits has no handler to report to, so
      // the error must still reach the caller
      expect(error).toBeInstanceOf(TxSettledError);
      expect(error.cause).toBe(refreshError);
    });
  });

  describe('stale operations', () => {
    it('does nothing for an invalid address', async () => {
      const sendTransaction = vi.fn(legacySdk());
      await run(
        { sendTransaction },
        { validateAddress: vi.fn(async () => false) },
      );
      expect(sendTransaction).not.toHaveBeenCalled();
    });

    it('does not send if the flow went stale during address validation', async () => {
      let current = true;
      const sendTransaction = vi.fn(legacySdk());
      await run(
        { sendTransaction },
        {
          isCurrent: () => current,
          validateAddress: async () => {
            current = false;
            return true;
          },
        },
      );
      expect(sendTransaction).not.toHaveBeenCalled();
    });

    it('does not reach the wallet if the flow went stale while building calls', async () => {
      let current = true;
      const sendAACalls = vi.fn(aaSdk());
      await run(
        {
          callsFn: async () => {
            current = false;
            return [];
          },
        },
        { isAA: true, sendAACalls, isCurrent: () => current },
      );
      expect(sendAACalls).not.toHaveBeenCalled();
    });

    it('aborts a legacy transaction that went stale before signing', async () => {
      let current = true;
      const send = vi.fn();
      const cb = createCallbacks();
      await expect(
        run(
          {
            ...cb,
            sendTransaction: legacySdk(
              { stage: TransactionCallbackStage.GAS_LIMIT },
              () => {
                current = false;
              },
              { stage: TransactionCallbackStage.SIGN },
              send,
            ),
          },
          { isCurrent: () => current },
        ),
      ).rejects.toBeInstanceOf(TxStaleError);
      expect(send).not.toHaveBeenCalled();
      expect(cb.onSign).not.toHaveBeenCalled();
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('aborts an AA transaction that went stale before signing', async () => {
      let current = true;
      const send = vi.fn();
      const cb = createCallbacks();
      // mirrors useSendAACalls: SIGN is awaited before sendCalls, errors are
      // reported as ERROR and rethrown
      const sendAACalls = async (
        _calls: unknown,
        callback: (props: TxCallbackProps) => Promise<void>,
      ) => {
        current = false;
        try {
          await callback({ stage: TransactionCallbackStage.SIGN });
          send();
        } catch (error) {
          await callback({ stage: TransactionCallbackStage.ERROR, error });
          throw error;
        }
      };
      await expect(
        run(
          { ...cb, callsFn: async () => [] },
          { isAA: true, sendAACalls, isCurrent: () => current },
        ),
      ).rejects.toBeInstanceOf(TxStaleError);
      expect(send).not.toHaveBeenCalled();
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('ignores stages reported after the flow went stale', async () => {
      let current = true;
      const cb = createCallbacks();
      await run(
        {
          ...cb,
          sendTransaction: legacySdk(
            { stage: TransactionCallbackStage.SIGN },
            () => {
              current = false;
            },
            { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
            {
              stage: TransactionCallbackStage.CONFIRMATION,
              payload: receipt(),
            },
            { stage: TransactionCallbackStage.DONE },
          ),
        },
        { isCurrent: () => current },
      );

      expect(cb.onSign).toHaveBeenCalledTimes(1);
      expect(cb.onReceipt).not.toHaveBeenCalled();
      expect(cb.onConfirmation).not.toHaveBeenCalled();
      expect(cb.onSuccess).not.toHaveBeenCalled();
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('does not reach the wallet when superseded while onSign runs', async () => {
      let current = true;
      const send = vi.fn();
      const cb = createCallbacks();
      cb.onSign.mockImplementation(async () => {
        current = false;
      });
      await expect(
        run(
          {
            ...cb,
            sendTransaction: legacySdk(
              { stage: TransactionCallbackStage.SIGN },
              send,
            ),
          },
          { isCurrent: () => current },
        ),
      ).rejects.toBeInstanceOf(TxStaleError);
      expect(cb.onSign).toHaveBeenCalledTimes(1);
      expect(send).not.toHaveBeenCalled();
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('does not reach the wallet with an AA batch superseded while onSign runs', async () => {
      let current = true;
      const send = vi.fn();
      const cb = createCallbacks();
      cb.onSign.mockImplementation(async () => {
        current = false;
      });
      // mirrors useSendAACalls: SIGN is awaited right before sendCalls
      const sendAACalls = async (
        _calls: unknown,
        callback: (props: TxCallbackProps) => Promise<void>,
      ) => {
        try {
          await callback({ stage: TransactionCallbackStage.SIGN });
          send();
        } catch (error) {
          await callback({ stage: TransactionCallbackStage.ERROR, error });
          throw error;
        }
      };
      await expect(
        run(
          { ...cb, callsFn: async () => [] },
          { isAA: true, sendAACalls, isCurrent: () => current },
        ),
      ).rejects.toBeInstanceOf(TxStaleError);
      expect(send).not.toHaveBeenCalled();
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('reports a superseded tx that settled before its follow-up read failed as settled', async () => {
      let current = true;
      const cb = createCallbacks();
      const failure = new Error('confirmations read');
      await expect(
        run(
          {
            ...cb,
            sendTransaction: legacySdk(
              { stage: TransactionCallbackStage.SIGN },
              { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
              {
                stage: TransactionCallbackStage.CONFIRMATION,
                payload: receipt(),
              },
              () => {
                current = false;
                throw failure;
              },
            ),
          },
          { isCurrent: () => current },
        ),
      ).rejects.toSatisfy(
        (error: unknown) =>
          error instanceof TxSettledError &&
          error.cause === failure &&
          error.txHash === TX_HASH,
      );
      // the UI shows a newer flow: nothing is reported to it
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('reports a tx sent after the flow was superseded and never read back as sent', async () => {
      let current = true;
      const cb = createCallbacks();
      const timeout = new Error('Timed out while waiting for transaction');
      await expect(
        run(
          {
            ...cb,
            sendTransaction: legacySdk(
              { stage: TransactionCallbackStage.SIGN },
              () => {
                current = false;
              },
              { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
              () => {
                throw timeout;
              },
            ),
          },
          { isCurrent: () => current },
        ),
      ).rejects.toSatisfy(
        (error: unknown) =>
          error instanceof TxSentDataUnavailableError &&
          error.cause === timeout &&
          error.txHashOrCallId === TX_HASH,
      );
      expect(cb.onReceipt).not.toHaveBeenCalled();
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('reports a superseded AA batch that was never read back as sent', async () => {
      let current = true;
      const cb = createCallbacks();
      const lost = new Error('status poll failed');
      cb.onReceipt.mockImplementation(() => {
        current = false;
      });
      await expect(
        run(
          { ...cb, callsFn: async () => [] },
          {
            isAA: true,
            sendAACalls: aaSdk({ lostAfterReceipt: lost }),
            isCurrent: () => current,
          },
        ),
      ).rejects.toSatisfy(
        (error: unknown) =>
          error instanceof TxSentDataUnavailableError &&
          error.txHashOrCallId === CALL_ID,
      );
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('reports a superseded tx that reverted as stale, not settled', async () => {
      let current = true;
      const cb = createCallbacks();
      await expect(
        run(
          {
            ...cb,
            sendTransaction: legacySdk(
              { stage: TransactionCallbackStage.SIGN },
              { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
              () => {
                current = false;
              },
              {
                stage: TransactionCallbackStage.CONFIRMATION,
                payload: receipt('reverted'),
              },
              { stage: TransactionCallbackStage.DONE },
            ),
          },
          { isCurrent: () => current },
        ),
      ).rejects.toBeInstanceOf(TxStaleError);
      expect(cb.onFailure).not.toHaveBeenCalled();
    });
  });

  describe('stepwise flows', () => {
    const steps: TxStep[] = [
      { stepId: 'unwrap', to: ADDRESS },
      { stepId: 'stake', to: ADDRESS, value: 1n },
    ];
    const settledStages = (hash: Hash): Stage[] => [
      { stage: TransactionCallbackStage.SIGN },
      { stage: TransactionCallbackStage.RECEIPT, payload: hash },
      { stage: TransactionCallbackStage.CONFIRMATION, payload: receipt() },
      { stage: TransactionCallbackStage.DONE },
    ];

    it('sends the steps one by one and tells each stage which step reports', async () => {
      const cb = createCallbacks();
      const sendStep = vi.fn(
        async (step: TxStep, callback: TransactionCallback) =>
          legacySdk(
            ...settledStages(step.stepId === 'unwrap' ? TX_HASH : TX_HASH_2),
          )(callback),
      );
      const callsFn = vi.fn(async () => steps);

      const result = await runSteps({ ...cb, callsFn, sendStep });
      const { ctx } = result;

      expect(callsFn).toHaveBeenCalledWith(
        expect.objectContaining({ isAA: false }),
      );
      expect(sendStep.mock.calls.map(([step]) => step.stepId)).toEqual([
        'unwrap',
        'stake',
      ]);
      expect(cb.onSign.mock.calls.map(([args]) => args.ctx.stepId)).toEqual([
        'unwrap',
        'stake',
      ]);
      expect(
        cb.onSuccess.mock.calls.map(([args]) => [args.ctx.stepId, args.txHash]),
      ).toEqual([
        ['unwrap', TX_HASH],
        ['stake', TX_HASH_2],
      ]);
      // the stake's stages see the unwrap done, their own step as it goes
      const stakeSign = cb.onSign.mock.calls[1]?.[0].ctx;
      expect(stakeSign.status.unwrap).toBe('done');
      expect(isStepSent(stakeSign, 'stake')).toBe(false);
      expect(ctx.status).toEqual({ unwrap: 'done', stake: 'done' });
      expect(ctx.calls).toEqual(steps);
      expect(cb.onFailure).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        isSuccess: true,
        isInterrupted: false,
        isAborted: false,
      });
    });

    it('reports a failure before the second step was sent, with the first one done', async () => {
      const cb = createCallbacks();
      const rejected = new Error('User rejected the request');
      const sendStep = vi.fn(
        async (step: TxStep, callback: TransactionCallback) =>
          step.stepId === 'unwrap'
            ? legacySdk(...settledStages(TX_HASH))(callback)
            : legacySdk({ stage: TransactionCallbackStage.SIGN }, () => {
                throw rejected;
              })(callback),
      );

      const result = await runSteps({
        ...cb,
        callsFn: async () => steps,
        sendStep,
      });
      const { ctx } = result;

      expect(cb.onFailure).toHaveBeenCalledTimes(1);
      const args = cb.onFailure.mock.calls[0]?.[0];
      expect(args.error).toBe(rejected);
      expect(args.ctx.stepId).toBe('stake');
      expect(isStepSettled(args.ctx, 'unwrap')).toBe(true);
      expect(isStepSent(args.ctx, 'stake')).toBe(false);
      expect(ctx.status).toEqual({ unwrap: 'done' });
      expect(result).toMatchObject({
        isSuccess: false,
        isInterrupted: true,
        error: rejected,
      });
    });

    it('reports a step that was sent but never read back as sent, not interrupted', async () => {
      const cb = createCallbacks();
      const timeout = new Error('Timed out while waiting for transaction');
      const sendStep = vi.fn(
        async (step: TxStep, callback: TransactionCallback) =>
          step.stepId === 'unwrap'
            ? legacySdk(...settledStages(TX_HASH))(callback)
            : legacySdk(
                { stage: TransactionCallbackStage.SIGN },
                { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH_2 },
                () => {
                  throw timeout;
                },
              )(callback),
      );

      const result = await runSteps({
        ...cb,
        callsFn: async () => steps,
        sendStep,
      });

      expect(cb.onFailure).toHaveBeenCalledTimes(1);
      const args = cb.onFailure.mock.calls[0]?.[0];
      expect(args.error).toBeInstanceOf(TxSentDataUnavailableError);
      expect(args.error.cause).toBe(timeout);
      expect(args.error.txHashOrCallId).toBe(TX_HASH_2);
      // the step did reach the network: not an interrupted flow to resume
      expect(isStepSent(args.ctx, 'stake')).toBe(true);
      expect(isStepSettled(args.ctx, 'stake')).toBe(false);
      expect(result).toMatchObject({ isSuccess: false, isInterrupted: false });
    });

    it('reports a settled step whose follow-up read failed as settled', async () => {
      const cb = createCallbacks();
      const sendStep = vi.fn(
        async (_step: TxStep, callback: TransactionCallback) =>
          legacySdk(
            { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
            {
              stage: TransactionCallbackStage.CONFIRMATION,
              payload: receipt(),
            },
            () => {
              throw new Error('confirmations read');
            },
          )(callback),
      );

      const { ctx } = await runSteps({
        ...cb,
        callsFn: async () => [steps[0]],
        sendStep,
      });

      expect(reportedError(cb.onFailure)).toBeInstanceOf(TxSettledError);
      expect(isStepSettled(ctx, 'unwrap')).toBe(true);
      expect(ctx.status.unwrap).not.toBe('done');
    });

    it('rejects when there is no onFailure, like a legacy flow', async () => {
      const failed = new Error('boom');
      await expect(
        runSteps({
          callsFn: async () => steps,
          sendStep: async () => {
            throw failed;
          },
        }),
      ).rejects.toBe(failed);
    });

    it('reports a failing callsFn as a failure of the flow', async () => {
      const cb = createCallbacks();
      const bad = new Error('quote changed');
      const { ctx } = await runSteps({
        ...cb,
        callsFn: async () => {
          throw bad;
        },
        sendStep: vi.fn(),
      });
      expect(reportedError(cb.onFailure)).toBe(bad);
      expect(ctx.stepId).toBeUndefined();
    });

    it('signs an AA batch as one tx reporting as its last step', async () => {
      const cb = createCallbacks();
      const sendAACalls = vi.fn(aaSdk());
      const sendStep = vi.fn();
      const callsFn = vi.fn(async () => steps);

      const { ctx } = await runSteps(
        { ...cb, callsFn, sendStep },
        { isAA: true, sendAACalls },
      );

      expect(callsFn).toHaveBeenCalledWith(
        expect.objectContaining({ isAA: true }),
      );
      expect(sendAACalls).toHaveBeenCalledWith(steps, expect.any(Function));
      expect(sendStep).not.toHaveBeenCalled();
      expect(cb.onSign).toHaveBeenCalledWith(
        expect.objectContaining({
          ctx: expect.objectContaining({ stepId: 'stake' }),
        }),
      );
      expect(ctx.status).toEqual({ unwrap: 'done', stake: 'done' });
    });

    it('ends a stale flow silently: nothing is reported', async () => {
      const cb = createCallbacks();
      let current = true;
      const sendStep = vi.fn(
        async (_step: TxStep, callback: TransactionCallback) =>
          legacySdk(
            () => {
              current = false;
            },
            { stage: TransactionCallbackStage.SIGN },
          )(callback),
      );
      await expect(
        runSteps(
          { ...cb, callsFn: async () => steps, sendStep },
          { isCurrent: () => current },
        ),
      ).resolves.toMatchObject({ isAborted: true, isSuccess: false });
      expect(cb.onFailure).not.toHaveBeenCalled();
      expect(cb.onSign).not.toHaveBeenCalled();
    });

    it('does not send a step superseded while onSign runs', async () => {
      const cb = createCallbacks();
      let current = true;
      const send = vi.fn();
      cb.onSign.mockImplementation(async () => {
        current = false;
      });
      const sendStep = vi.fn(
        async (_step: TxStep, callback: TransactionCallback) =>
          legacySdk({ stage: TransactionCallbackStage.SIGN }, send)(callback),
      );
      await expect(
        runSteps(
          { ...cb, callsFn: async () => steps, sendStep },
          { isCurrent: () => current },
        ),
      ).resolves.toMatchObject({ isAborted: true, isSuccess: false });
      expect(sendStep).toHaveBeenCalledTimes(1);
      expect(send).not.toHaveBeenCalled();
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('reports a superseded flow whose last step settled as succeeded', async () => {
      const cb = createCallbacks();
      let current = true;
      const failure = new Error('confirmations read');
      const sendStep = vi.fn(
        async (step: TxStep, callback: TransactionCallback) =>
          step.stepId === 'unwrap'
            ? legacySdk(...settledStages(TX_HASH))(callback)
            : legacySdk(
                { stage: TransactionCallbackStage.SIGN },
                { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH_2 },
                () => {
                  current = false;
                },
                {
                  stage: TransactionCallbackStage.CONFIRMATION,
                  payload: receipt(),
                },
                () => {
                  throw failure;
                },
              )(callback),
      );

      const result = await runSteps(
        { ...cb, callsFn: async () => steps, sendStep },
        { isCurrent: () => current },
      );

      // the stake is on chain: a success without a Retry, nothing reported
      expect(result).toMatchObject({
        isSuccess: true,
        isInterrupted: false,
        isAborted: true,
      });
      expect(result.error).toBeInstanceOf(TxSettledError);
      expect((result.error as TxSettledError).cause).toBe(failure);
      expect(isStepSettled(result.ctx, 'stake')).toBe(true);
      // only the unwrap reported its confirmation, the stake was stale by then
      expect(
        cb.onConfirmation.mock.calls.map(([args]) => args.ctx.stepId),
      ).toEqual(['unwrap']);
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('reports a superseded flow whose last step was sent but never read back as sent', async () => {
      const cb = createCallbacks();
      let current = true;
      const timeout = new Error('Timed out while waiting for transaction');
      const sendStep = vi.fn(
        async (step: TxStep, callback: TransactionCallback) =>
          step.stepId === 'unwrap'
            ? legacySdk(...settledStages(TX_HASH))(callback)
            : legacySdk(
                { stage: TransactionCallbackStage.SIGN },
                () => {
                  current = false;
                },
                { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH_2 },
                () => {
                  throw timeout;
                },
              )(callback),
      );

      const result = await runSteps(
        { ...cb, callsFn: async () => steps, sendStep },
        { isCurrent: () => current },
      );

      // it may have landed: not a failure to retry, not an interruption
      expect(result).toMatchObject({
        isSuccess: false,
        isInterrupted: false,
        isAborted: true,
      });
      expect(result.error).toBeInstanceOf(TxSentDataUnavailableError);
      expect((result.error as TxSentDataUnavailableError).txHashOrCallId).toBe(
        TX_HASH_2,
      );
      expect(isStepSent(result.ctx, 'stake')).toBe(true);
      expect(cb.onReceipt).toHaveBeenCalledTimes(1);
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('stops a superseded flow before its next step, keeping what landed', async () => {
      const cb = createCallbacks();
      let current = true;
      cb.onSuccess.mockImplementation(() => {
        current = false;
      });
      const sendStep = vi.fn(
        async (step: TxStep, callback: TransactionCallback) =>
          legacySdk(
            ...settledStages(step.stepId === 'unwrap' ? TX_HASH : TX_HASH_2),
          )(callback),
      );

      const result = await runSteps(
        { ...cb, callsFn: async () => steps, sendStep },
        { isCurrent: () => current },
      );

      expect(cb.onSign).toHaveBeenCalledTimes(1);
      expect(result).toMatchObject({
        isSuccess: false,
        isInterrupted: true,
        isAborted: true,
      });
      expect(result.error).toBeUndefined();
      expect(result.ctx.status).toEqual({ unwrap: 'done' });
      expect(cb.onFailure).not.toHaveBeenCalled();
    });

    it('runs prepare first and hands its data to every stage', async () => {
      const cb = createCallbacks();
      const prepare = vi.fn(async () => ({ amount: 7n }));
      const callsFn = vi.fn(async (ctx: { data: { amount: bigint } }) => [
        { stepId: 'stake', to: ADDRESS, value: ctx.data.amount },
      ]);
      const sendStep = vi.fn(
        async (_step: TxStep, callback: TransactionCallback) =>
          legacySdk(...settledStages(TX_HASH))(callback),
      );

      const { ctx } = await runSteps({ ...cb, prepare, callsFn, sendStep });

      expect(prepare).toHaveBeenCalledWith(
        expect.objectContaining({ data: undefined, isAA: false }),
      );
      expect(callsFn).toHaveBeenCalledWith(
        expect.objectContaining({ data: { amount: 7n } }),
      );
      expect(sendStep).toHaveBeenCalledWith(
        expect.objectContaining({ value: 7n }),
        expect.any(Function),
        expect.objectContaining({ data: { amount: 7n } }),
      );
      expect(cb.onSuccess).toHaveBeenCalledWith(
        expect.objectContaining({
          ctx: expect.objectContaining({ data: { amount: 7n } }),
        }),
      );
      expect(ctx.data).toEqual({ amount: 7n });
    });

    it('reports a failing prepare before any step, without data', async () => {
      const cb = createCallbacks();
      const bad = new Error('amount is null');
      const callsFn = vi.fn();
      const { ctx } = await runSteps({
        ...cb,
        prepare: async () => {
          throw bad;
        },
        callsFn,
        sendStep: vi.fn(),
      });
      expect(callsFn).not.toHaveBeenCalled();
      const args = cb.onFailure.mock.calls[0]?.[0];
      expect(args.error).toBe(bad);
      expect(args.ctx.data).toBeUndefined();
      expect(ctx.calls).toEqual([]);
    });
  });
});

describe('runTxFlow tx blocks', () => {
  const mined = (status: 'success' | 'reverted', blockNumber: bigint) => ({
    ...receipt(status),
    blockNumber,
  });

  it('reports the block of every mined tx, a reverted one included', async () => {
    const onTxBlock = vi.fn();
    const sendTransaction = legacySdk(
      { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
      {
        stage: TransactionCallbackStage.CONFIRMATION,
        payload: mined('success', 7n),
      },
      { stage: TransactionCallbackStage.DONE },
      { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH_2 },
      {
        stage: TransactionCallbackStage.CONFIRMATION,
        payload: mined('reverted', 9n),
      },
    );

    await expect(
      run({ sendTransaction }, { onTxBlock }),
    ).rejects.toBeInstanceOf(TransactionRevertedError);
    // DONE of a legacy tx carries no block: the receiver drops it
    expect(onTxBlock.mock.calls).toEqual([[7n], [undefined], [9n]]);
  });

  it('reports the block an EIP-5792 batch gives at DONE', async () => {
    const onTxBlock = vi.fn();
    const sendAACalls = vi.fn(
      async (
        _calls: unknown,
        callback: (props: TxCallbackProps) => Promise<void>,
      ) => {
        await callback({ stage: TransactionCallbackStage.SIGN });
        await callback({
          stage: TransactionCallbackStage.RECEIPT,
          callId: CALL_ID,
        });
        await callback({
          stage: TransactionCallbackStage.DONE,
          txHash: TX_HASH,
          blockNumber: 11n,
        });
      },
    );

    await runSteps(
      {
        callsFn: async () => [{ stepId: 'main', to: ADDRESS }],
        sendStep: vi.fn(),
      },
      { isAA: true, sendAACalls, onTxBlock },
    );
    expect(onTxBlock).toHaveBeenCalledWith(11n);
  });

  it('reports the hash of every legacy tx at its receipt', async () => {
    const onTxSent = vi.fn();
    const sendTransaction = legacySdk(
      { stage: TransactionCallbackStage.RECEIPT, payload: TX_HASH },
      {
        stage: TransactionCallbackStage.CONFIRMATION,
        payload: mined('success', 7n),
      },
      { stage: TransactionCallbackStage.DONE },
    );

    await run({ sendTransaction }, { onTxSent });
    expect(onTxSent.mock.calls).toEqual([[{ txHash: TX_HASH }]]);
  });

  it('reports a batch by its call id, then by its hash at DONE', async () => {
    const onTxSent = vi.fn();
    const sendAACalls = vi.fn(
      async (
        _calls: unknown,
        callback: (props: TxCallbackProps) => Promise<void>,
      ) => {
        await callback({ stage: TransactionCallbackStage.SIGN });
        await callback({
          stage: TransactionCallbackStage.RECEIPT,
          callId: CALL_ID,
        });
        await callback({
          stage: TransactionCallbackStage.DONE,
          txHash: TX_HASH,
          blockNumber: 11n,
        });
      },
    );

    await runSteps(
      {
        callsFn: async () => [{ stepId: 'main', to: ADDRESS }],
        sendStep: vi.fn(),
      },
      { isAA: true, sendAACalls, onTxSent },
    );
    expect(onTxSent.mock.calls).toEqual([
      [{ callId: CALL_ID }],
      [{ txHash: TX_HASH }],
    ]);
  });

  it('waits for the previous tx after the address check, before reading', async () => {
    const order: string[] = [];
    const validateAddress = vi.fn(async () => {
      order.push('validate');
      return true;
    });
    const waitForPrevTx = vi.fn(async () => {
      order.push('wait');
    });

    await runSteps(
      {
        prepare: async () => {
          order.push('prepare');
        },
        callsFn: async () => [{ stepId: 'main', to: ADDRESS }],
        sendStep: async () => {
          order.push('send');
        },
      },
      { validateAddress, waitForPrevTx },
    );
    expect(order).toEqual(['validate', 'wait', 'prepare', 'send']);
  });

  it('aborts a flow that went stale while waiting', async () => {
    let isCurrent = true;
    const prepare = vi.fn();
    const onFailure = vi.fn();

    const result = await runSteps(
      {
        prepare,
        callsFn: async () => [{ stepId: 'main', to: ADDRESS }],
        sendStep: vi.fn(),
        onFailure,
      },
      {
        isCurrent: () => isCurrent,
        waitForPrevTx: async () => {
          isCurrent = false;
        },
      },
    );
    expect(result.isAborted).toBe(true);
    expect(prepare).not.toHaveBeenCalled();
    expect(onFailure).not.toHaveBeenCalled();
  });

  it('does not wait for an address that fails validation', async () => {
    const waitForPrevTx = vi.fn(async () => {});

    await run({}, { validateAddress: vi.fn(async () => false), waitForPrevTx });
    expect(waitForPrevTx).not.toHaveBeenCalled();
  });
});
