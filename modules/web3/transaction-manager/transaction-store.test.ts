import { describe, expect, it, vi } from 'vitest';
import type { Address } from 'viem';

import {
  createTransactionStore,
  isCurrentTransactionPending,
  isTransacting,
} from './transaction-store';

const FROM: Address = '0x00000000000000000000000000000000000000aa';
const OTHER: Address = '0x00000000000000000000000000000000000000bb';
const STAKE = { label: 'Stake', chainId: 1, from: FROM, token: 'ETH' };

describe('createTransactionStore', () => {
  it('records a started transaction as pending and current', () => {
    const store = createTransactionStore();
    const tx = store.startTransaction(STAKE, 'form');
    const record = store.getState().transactions.get(tx.id);

    expect(record).toMatchObject({ ...STAKE, id: tx.id, status: 'pending' });
    expect(record?.startedAt).toEqual(expect.any(Number));
    expect(store.getState().currentId).toBe(tx.id);
    expect(tx.isCurrent()).toBe(true);
    expect(isTransacting(store.getState())).toBe(true);
  });

  it('gives every transaction its own id', () => {
    const store = createTransactionStore();
    const a = store.startTransaction(STAKE, 'form');
    const b = store.startTransaction(STAKE, 'form');
    expect(a.id).not.toBe(b.id);
    expect(store.getState().transactions.size).toBe(2);
  });

  it('finishes a transaction once: a later result changes nothing', () => {
    const store = createTransactionStore();
    const tx = store.startTransaction(STAKE, 'form');
    tx.finish('rejected');
    tx.finish('success');

    const record = store.getState().transactions.get(tx.id);
    expect(record?.status).toBe('rejected');
    expect(record?.finishedAt).toEqual(expect.any(Number));
    expect(isTransacting(store.getState())).toBe(false);
  });

  it('lets a superseded transaction finish only itself', () => {
    const store = createTransactionStore();
    const old = store.startTransaction(STAKE, 'form');
    const next = store.startTransaction(STAKE, 'form');
    expect(old.isCurrent()).toBe(false);

    old.finish('aborted');
    const { transactions, currentId } = store.getState();
    expect(transactions.get(old.id)?.status).toBe('aborted');
    expect(transactions.get(next.id)?.status).toBe('pending');
    expect(currentId).toBe(next.id);
    expect(isTransacting(store.getState())).toBe(true);
  });

  it('stops following the current transaction of a released owner only', () => {
    const store = createTransactionStore();
    const tx = store.startTransaction(STAKE, 'stake-form');

    store.release('withdrawal-form');
    expect(tx.isCurrent()).toBe(true);

    store.release('stake-form');
    expect(tx.isCurrent()).toBe(false);
    // still on its way: the wallet or the network has it
    expect(isTransacting(store.getState())).toBe(true);
  });

  it('stops counting a pending transaction as followed once its owner is released', () => {
    const store = createTransactionStore();
    const tx = store.startTransaction(STAKE, 'stake-form');
    expect(isCurrentTransactionPending(store.getState())).toBe(true);

    store.release('stake-form');
    expect(isCurrentTransactionPending(store.getState())).toBe(false);
    expect(isTransacting(store.getState())).toBe(true);

    tx.finish('success');
    store.startTransaction(STAKE, 'stake-form');
    expect(isCurrentTransactionPending(store.getState())).toBe(true);
  });

  it('counts a followed transaction as pending until it finishes', () => {
    const store = createTransactionStore();
    const tx = store.startTransaction(STAKE, 'form');
    tx.finish('success');
    expect(isCurrentTransactionPending(store.getState())).toBe(false);
  });

  it('tells subscribers of every change with a new state', () => {
    const store = createTransactionStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    const before = store.getState();

    const tx = store.startTransaction(STAKE, 'form');
    tx.finish('success');
    expect(listener).toHaveBeenCalledTimes(2);
    expect(store.getState()).not.toBe(before);

    unsubscribe();
    store.startTransaction(STAKE, 'form');
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('keeps the latest finished transactions and every pending one', () => {
    const store = createTransactionStore();
    const pending = store.startTransaction(STAKE, 'form');
    const finished = Array.from({ length: 60 }, () => {
      const tx = store.startTransaction(STAKE, 'form');
      tx.finish('success');
      return tx.id;
    });

    const { transactions } = store.getState();
    expect(transactions.has(pending.id)).toBe(true);
    expect(transactions.has(finished[0])).toBe(false);
    expect(transactions.has(finished[59])).toBe(true);
    expect(transactions.size).toBe(51);
  });

  describe('sent ids', () => {
    const HASH_A = `0x${'a'.repeat(64)}` as const;
    const HASH_B = `0x${'b'.repeat(64)}` as const;
    const recordOf = (
      store: ReturnType<typeof createTransactionStore>,
      id: string,
    ) => store.getState().transactions.get(id);

    it('keeps the last hash: the action after its approve', () => {
      const store = createTransactionStore();
      const tx = store.startTransaction({ ...STAKE, type: 'eoa' }, 'form');
      tx.recordSent({ txHash: HASH_A });
      tx.recordSent({ txHash: HASH_B });
      expect(recordOf(store, tx.id)).toMatchObject({
        type: 'eoa',
        txHash: HASH_B,
      });
      expect(recordOf(store, tx.id)?.callId).toBeUndefined();
    });

    it('keeps a batch call id once its hash is known', () => {
      const store = createTransactionStore();
      const tx = store.startTransaction({ ...STAKE, type: 'bundle' }, 'form');
      tx.recordSent({ callId: 'call-1' });
      tx.recordSent({ txHash: HASH_A });
      expect(recordOf(store, tx.id)).toMatchObject({
        type: 'bundle',
        callId: 'call-1',
        txHash: HASH_A,
      });
    });

    it('tells no listener when nothing new is recorded', () => {
      const store = createTransactionStore();
      const tx = store.startTransaction(STAKE, 'form');
      tx.recordSent({ txHash: HASH_A });
      const listener = vi.fn();
      store.subscribe(listener);
      tx.recordSent({ txHash: HASH_A });
      tx.recordSent({});
      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('blocks', () => {
    it('keeps the latest block of an account on a chain until served', () => {
      const store = createTransactionStore();
      const a = store.startTransaction(STAKE, 'form');
      a.recordBlock(12n);
      store.startTransaction(STAKE, 'form').recordBlock(10n);

      const block = store.getPendingBlock({ chainId: 1, address: FROM });
      expect(block?.blockNumber).toBe(12n);
      expect(store.getState().transactions.get(a.id)?.blockNumber).toBe(12n);

      if (!block) throw new Error('no block');
      store.markBlockServed(block);
      expect(store.getPendingBlock({ chainId: 1, address: FROM })).toBeNull();
    });

    it('keeps a later block that came while an earlier one was served', () => {
      const store = createTransactionStore();
      store.startTransaction(STAKE, 'form').recordBlock(10n);
      const served = store.getPendingBlock({ chainId: 1, address: FROM });
      store.startTransaction(STAKE, 'form').recordBlock(11n);

      if (!served) throw new Error('no block');
      store.markBlockServed(served);
      expect(
        store.getPendingBlock({ chainId: 1, address: FROM })?.blockNumber,
      ).toBe(11n);
    });

    it('has no block for another account or chain, nor without an account', () => {
      const store = createTransactionStore();
      store.startTransaction(STAKE, 'form').recordBlock(10n);
      expect(store.getPendingBlock({ chainId: 1, address: OTHER })).toBeNull();
      expect(store.getPendingBlock({ chainId: 10, address: FROM })).toBeNull();

      const fresh = createTransactionStore();
      fresh.startTransaction({ chainId: 1 }, 'form').recordBlock(10n);
      expect(fresh.getPendingBlock({ chainId: 1, address: FROM })).toBeNull();
    });
  });
});
