import { getAddress } from 'viem';

import {
  LEND_PENDING_AWAITED_MS,
  LEND_PENDING_INDEXED_GRACE_MS,
  LEND_PENDING_MAX_AGE_MS,
  LEND_PENDING_RECORDS_LIMIT,
  addPendingRecord,
  getAwaitedRecord,
  getPendingTransactions,
  getTransactionHashes,
  markIndexedRecords,
  readPendingRecords,
  type LendPendingRecord,
} from '../records';

import type { Address, Hash, Hex } from 'viem';

const CORE = getAddress('0x00000000000000000000000000000000000000c0');
const WALLET = getAddress('0x00000000000000000000000000000000000000e1');
const OTHER = getAddress('0x00000000000000000000000000000000000000e2');
const MARKET_ID: Hex = `0x${'11'.repeat(32)}`;
const OTHER_MARKET_ID: Hex = `0x${'22'.repeat(32)}`;
const NOW = 1_800_000_000_000;
const SCOPE = { chainId: 1, core: CORE, marketId: MARKET_ID };

const hashOf = (index: number): Hash =>
  `0x${index.toString(16).padStart(64, '0')}`;

const coreRow = (hash: Hash, onBehalf: Address = WALLET) => ({
  source: 'core' as const,
  type: 'Borrow',
  blockTime: '1800000000',
  transactionHash: hash,
  assets: '5',
  caller: onBehalf,
  onBehalf,
  receiver: onBehalf,
});

const record = (
  index: number,
  overrides: Partial<LendPendingRecord> = {},
): LendPendingRecord => ({
  chainId: 1,
  core: CORE,
  marketId: MARKET_ID,
  account: WALLET,
  hash: hashOf(index),
  addedAt: NOW - index,
  rows: [coreRow(hashOf(index))],
  ...overrides,
});

describe('readPendingRecords', () => {
  it('keeps nothing of what is not a list of records', () => {
    expect(readPendingRecords(null, NOW)).toEqual([]);
    expect(readPendingRecords({ hash: hashOf(1) }, NOW)).toEqual([]);
  });

  it('drops a record it cannot read and keeps the others', () => {
    const broken = [
      { ...record(1), hash: 'not a hash' },
      { ...record(2), rows: [] },
      { ...record(3), rows: [{ ...coreRow(hashOf(3)), assets: '-1' }] },
    ];

    expect(readPendingRecords([...broken, record(4)], NOW)).toEqual([
      record(4),
    ]);
  });

  it('keeps a listed record for the grace time, then drops it', () => {
    const listed = record(1, { indexedAt: NOW });

    expect(
      readPendingRecords([listed], NOW + LEND_PENDING_INDEXED_GRACE_MS),
    ).toEqual([listed]);
    expect(
      readPendingRecords([listed], NOW + LEND_PENDING_INDEXED_GRACE_MS + 1),
    ).toEqual([]);
  });

  it('drops a record the indexer never listed once it is a day old', () => {
    const unlisted = record(1, { addedAt: NOW });

    expect(
      readPendingRecords([unlisted], NOW + LEND_PENDING_MAX_AGE_MS),
    ).toEqual([unlisted]);
    expect(
      readPendingRecords([unlisted], NOW + LEND_PENDING_MAX_AGE_MS + 1),
    ).toEqual([]);
  });

  it('keeps the newest records up to the limit', () => {
    const records = Array.from(
      { length: LEND_PENDING_RECORDS_LIMIT + 2 },
      (_, index) => record(index + 1),
    );

    const kept = readPendingRecords([...records].reverse(), NOW);

    expect(kept).toHaveLength(LEND_PENDING_RECORDS_LIMIT);
    expect(kept[0]).toEqual(record(1));
  });

  it('counts a time ahead of the clock as the oldest', () => {
    const ahead = record(1, { addedAt: NOW + 1000 });

    expect(readPendingRecords([ahead, record(2)], NOW)).toEqual([
      record(2),
      ahead,
    ]);
  });
});

describe('addPendingRecord', () => {
  it('replaces the record of the same transaction and market', () => {
    const replaced = record(1, { addedAt: NOW });

    expect(addPendingRecord([record(1), record(2)], replaced, NOW)).toEqual([
      replaced,
      record(2),
    ]);
  });

  it('keeps the records of one transaction in two markets', () => {
    const otherMarket = record(1, { marketId: OTHER_MARKET_ID });

    expect(addPendingRecord([record(1)], otherMarket, NOW)).toHaveLength(2);
  });
});

describe('markIndexedRecords', () => {
  it('stamps the records the indexer lists, whatever the case of the hash', () => {
    const listed = getTransactionHashes([
      {
        transactionHash: hashOf(0xab).toUpperCase().replace('0X', '0x') as Hash,
      },
    ]);

    expect(markIndexedRecords([record(0xab), record(2)], listed, NOW)).toEqual([
      record(0xab, { indexedAt: NOW }),
      record(2),
    ]);
  });

  it('changes nothing when no record is newly listed', () => {
    const records = [record(1, { indexedAt: NOW - 5 }), record(2)];

    expect(
      markIndexedRecords(records, new Set([hashOf(1), hashOf(3)]), NOW),
    ).toBeUndefined();
  });
});

describe('getPendingTransactions', () => {
  it('reads the rows of the market as the table reads the indexer rows', () => {
    const [transaction] = getPendingTransactions([record(1)], SCOPE);

    expect(transaction.hash).toBe(hashOf(1));
    expect(transaction.rows[0]).toMatchObject({
      type: 'Borrow',
      blockTime: 1_800_000_000,
      assets: 5n,
      onBehalf: WALLET,
    });
  });

  it('skips another chain, another deployment and another market', () => {
    const records = [
      record(1, { chainId: 5 }),
      record(2, { core: OTHER }),
      record(3, { marketId: OTHER_MARKET_ID }),
    ];

    expect(getPendingTransactions(records, SCOPE)).toEqual([]);
  });

  it('keeps only the rows of the account when one is given', () => {
    const mixed = record(1, {
      rows: [coreRow(hashOf(1)), coreRow(hashOf(1), OTHER)],
    });
    const scope = { ...SCOPE, account: WALLET };

    const transactions = getPendingTransactions(
      [mixed, record(2, { account: OTHER })],
      scope,
    );

    expect(transactions).toHaveLength(1);
    expect(transactions[0].rows).toHaveLength(1);
  });
});

describe('getAwaitedRecord', () => {
  it('finds the newest recent transaction the indexer does not list', () => {
    expect(getAwaitedRecord([record(1), record(2)], SCOPE, NOW)).toEqual(
      record(1),
    );
  });

  it('skips a listed, an old and another market’s transaction', () => {
    const records = [
      record(1, { indexedAt: NOW }),
      record(2, { addedAt: NOW - LEND_PENDING_AWAITED_MS }),
      record(3, { marketId: OTHER_MARKET_ID }),
    ];

    expect(getAwaitedRecord(records, SCOPE, NOW)).toBeUndefined();
  });

  it('skips a transaction with a time ahead of the clock', () => {
    const ahead = record(1, { addedAt: NOW + 1 });

    expect(getAwaitedRecord([ahead], SCOPE, NOW)).toBeUndefined();
  });
});
