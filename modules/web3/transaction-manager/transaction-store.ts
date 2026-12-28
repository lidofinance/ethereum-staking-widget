import type { Address, Hash } from 'viem';

import { type TxBlock, isTxBlockOf, recordTxBlock } from '../tx-flow/tx-block';

/** how a transaction ended; `aborted`: the app stopped it before the wallet */
export type TransactionResult = 'success' | 'rejected' | 'error' | 'aborted';

export type TransactionStatus = 'pending' | TransactionResult;

/** how it is sent: one transaction per step, or one EIP-5792 batch */
type TransactionType = 'eoa' | 'bundle';

/** what identifies what it sent, as the wallet and the chain report it */
type TransactionSentIds = {
  /** the hash of the last transaction sent: an approve's, then the action's */
  txHash?: Hash;
  /** a batch's EIP-5792 call id, known before its hash */
  callId?: string;
};

/** what a transaction is, as the app knows it at the start */
export type TransactionDescription = {
  /**
   * what the app finds it by, e.g. "withdrawal-claim": a constant of the
   * feature that sends it, never shown
   */
  kind?: string;
  /** what the user does, e.g. "Stake": display copy, free to change */
  label?: string;
  chainId: number;
  /** the account that sends it; none before a wallet connects */
  from?: Address;
  /** the token it spends or claims, by its key, e.g. "eth" (TOKENS) */
  token?: string;
  amount?: bigint;
  type?: TransactionType;
};

export type TransactionRecord = TransactionDescription &
  TransactionSentIds & {
    id: string;
    status: TransactionStatus;
    startedAt: number;
    finishedAt?: number;
    /** the block it got into, a reverted one included */
    blockNumber?: bigint;
  };

export type TransactionManagerState = {
  /** by id, in start order */
  transactions: ReadonlyMap<string, TransactionRecord>;
  /** the transaction the UI follows: the latest one, until its owner unmounts */
  currentId: string | null;
};

/** one transaction's side of the manager: it touches that transaction only */
type TransactionHandle = {
  id: string;
  /** false once a newer transaction started or the owner unmounted */
  isCurrent: () => boolean;
  /** the first result counts; later calls change nothing */
  finish: (result: TransactionResult) => void;
  recordBlock: (blockNumber: bigint) => void;
  /** what it sent: the ids given replace the ones known, the others stay */
  recordSent: (ids: TransactionSentIds) => void;
};

export type TransactionStore = {
  getState: () => TransactionManagerState;
  subscribe: (listener: () => void) => () => void;
  /** starts a transaction of `owner` (e.g. a mounted hook): the current one now */
  startTransaction: (
    description: TransactionDescription,
    owner: string,
  ) => TransactionHandle;
  /** the owner is gone: its transaction is no longer the one the UI follows */
  release: (owner: string) => void;
  /** the latest block a transaction of `from` on `chainId` got into, until served */
  getPendingBlock: (
    scope: Pick<TxBlock, 'chainId' | 'address'>,
  ) => TxBlock | null;
  /** the RPC serves `block`: reads need not wait for it, unless a later one came */
  markBlockServed: (block: TxBlock) => void;
};

// finished records kept for the UI; pending ones are always kept
const MAX_FINISHED = 50;

export const isTransacting = (state: TransactionManagerState) => {
  for (const record of state.transactions.values()) {
    if (record.status === 'pending') return true;
  }
  return false;
};

/** the transaction the UI follows is on its way: its owner is still mounted */
export const isCurrentTransactionPending = ({
  transactions,
  currentId,
}: TransactionManagerState) =>
  !!currentId && transactions.get(currentId)?.status === 'pending';

// drops the oldest finished records past the cap
const prune = (transactions: Map<string, TransactionRecord>) => {
  let finished = 0;
  for (const record of transactions.values()) {
    if (record.status !== 'pending') finished++;
  }
  for (const [id, record] of transactions) {
    if (finished <= MAX_FINISHED) break;
    if (record.status === 'pending') continue;
    transactions.delete(id);
    finished--;
  }
};

export const createTransactionStore = (): TransactionStore => {
  let state: TransactionManagerState = {
    transactions: new Map(),
    currentId: null,
  };
  // which owner started each pending or kept transaction
  const owners = new Map<string, string>();
  // reads wait for it, not the UI: no listener is told
  let pendingBlock: TxBlock | null = null;
  // ids are keys within this store only: a counter is unique enough
  let lastId = 0;
  const listeners = new Set<() => void>();

  const setState = (next: TransactionManagerState) => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  // a new map per change: subscribers compare snapshots by reference
  const updateRecord = (
    id: string,
    update: (record: TransactionRecord) => TransactionRecord | null,
  ) => {
    const record = state.transactions.get(id);
    const next = record && update(record);
    if (!next) return;
    const transactions = new Map(state.transactions);
    transactions.set(id, next);
    prune(transactions);
    setState({ ...state, transactions });
  };

  const startTransaction: TransactionStore['startTransaction'] = (
    description,
    owner,
  ) => {
    const id = `tx-${++lastId}`;
    const transactions = new Map(state.transactions);
    transactions.set(id, {
      ...description,
      id,
      status: 'pending',
      startedAt: Date.now(),
    });
    prune(transactions);
    owners.set(id, owner);
    for (const known of owners.keys()) {
      if (!transactions.has(known)) owners.delete(known);
    }
    setState({ transactions, currentId: id });

    return {
      id,
      isCurrent: () => state.currentId === id,
      finish: (result) =>
        updateRecord(id, (record) =>
          record.status === 'pending'
            ? { ...record, status: result, finishedAt: Date.now() }
            : null,
        ),
      recordBlock: (blockNumber) => {
        const { chainId, from } = description;
        // block numbers of an account's own txs: none without an account
        if (from) {
          pendingBlock = recordTxBlock(
            pendingBlock,
            { chainId, address: from },
            blockNumber,
          );
        }
        updateRecord(id, (record) => ({ ...record, blockNumber }));
      },
      recordSent: ({ txHash, callId }) =>
        updateRecord(id, (record) => {
          const next = {
            ...record,
            ...(txHash && { txHash }),
            ...(callId && { callId }),
          };
          return next.txHash === record.txHash && next.callId === record.callId
            ? null
            : next;
        }),
    };
  };

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    startTransaction,
    release: (owner) => {
      const { currentId } = state;
      if (currentId && owners.get(currentId) === owner) {
        setState({ ...state, currentId: null });
      }
    },
    getPendingBlock: (scope) =>
      pendingBlock && isTxBlockOf(pendingBlock, scope) ? pendingBlock : null,
    markBlockServed: (block) => {
      if (pendingBlock === block) pendingBlock = null;
    },
  };
};
