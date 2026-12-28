import { z } from 'zod';
import { isAddressEqual } from 'viem';

import { ADDRESS_SCHEMA, HASH_SCHEMA } from 'utils/zod';

import { LEND_TRANSACTION_SCHEMA } from '../indexer/schemas';

import type { Address, Hash, Hex } from 'viem';
import type { LendTransaction, LendTransactionJson } from '../indexer';

const MS_PER_MINUTE = 60_000;

export const LEND_PENDING_RECORDS_LIMIT = 20;
// A record stays this long after the indexer lists its transaction: the
// lists are cached apart, and one of them may still be without it.
export const LEND_PENDING_INDEXED_GRACE_MS = 10 * MS_PER_MINUTE;
// how long the indexer is asked more often for a transaction it does not list
export const LEND_PENDING_AWAITED_MS = 10 * MS_PER_MINUTE;
// A transaction the indexer never lists (it left the chain) is dropped by age.
export const LEND_PENDING_MAX_AGE_MS = 24 * 60 * MS_PER_MINUTE;
// far above the rows one transaction can log: bounds what is read from the storage
const RECORD_ROWS_LIMIT = 256;

/** the rows of one transaction of the account in one market */
export type LendPendingRecord = {
  chainId: number;
  core: Address;
  marketId: Hex;
  account: Address;
  hash: Hash;
  addedAt: number;
  // when the indexer first listed the transaction
  indexedAt?: number;
  rows: LendTransactionJson[];
};

const RECORD_SCHEMA = z.object({
  chainId: z.number().int(),
  core: ADDRESS_SCHEMA,
  marketId: HASH_SCHEMA,
  account: ADDRESS_SCHEMA,
  hash: HASH_SCHEMA,
  addedAt: z.number(),
  indexedAt: z.number().optional(),
  rows: z.array(LEND_TRANSACTION_SCHEMA).min(1).max(RECORD_ROWS_LIMIT),
});

const isRecord = (value: unknown): value is LendPendingRecord =>
  RECORD_SCHEMA.safeParse(value).success;

const isExpired = ({ addedAt, indexedAt }: LendPendingRecord, now: number) =>
  now > addedAt + LEND_PENDING_MAX_AGE_MS ||
  (indexedAt !== undefined && now > indexedAt + LEND_PENDING_INDEXED_GRACE_MS);

/**
 * The records worth keeping of what the storage holds, newest first: the
 * valid ones the indexer has not listed for long, up to the limit.
 */
export const readPendingRecords = (
  stored: unknown,
  now: number,
): LendPendingRecord[] => {
  if (!Array.isArray(stored)) return [];
  // a time from a clock that ran ahead counts as the oldest, so the limit can drop it
  const sortTime = ({ addedAt }: LendPendingRecord) =>
    addedAt > now ? 0 : addedAt;

  return stored
    .filter(isRecord)
    .filter((record) => !isExpired(record, now))
    .sort((a, b) => sortTime(b) - sortTime(a))
    .slice(0, LEND_PENDING_RECORDS_LIMIT);
};

const isSameRecord = (a: LendPendingRecord, b: LendPendingRecord) =>
  a.hash.toLowerCase() === b.hash.toLowerCase() &&
  a.marketId.toLowerCase() === b.marketId.toLowerCase();

/** the records with one more; it replaces the record of the same transaction and market */
export const addPendingRecord = (
  records: LendPendingRecord[],
  record: LendPendingRecord,
  now: number,
) =>
  readPendingRecords(
    [record, ...records.filter((kept) => !isSameRecord(kept, record))],
    now,
  );

/** lowercase hashes of the rows that carry one */
export const getTransactionHashes = (
  rows: readonly Pick<LendTransaction, 'transactionHash'>[],
): ReadonlySet<string> =>
  new Set(
    rows.flatMap(({ transactionHash }) =>
      transactionHash ? [transactionHash.toLowerCase()] : [],
    ),
  );

/** the records with the listed ones stamped; undefined when none changed */
export const markIndexedRecords = (
  records: LendPendingRecord[],
  listedHashes: ReadonlySet<string>,
  now: number,
): LendPendingRecord[] | undefined => {
  const isNewlyListed = ({ hash, indexedAt }: LendPendingRecord) =>
    indexedAt === undefined && listedHashes.has(hash.toLowerCase());
  if (!records.some(isNewlyListed)) return undefined;
  return records.map((record) =>
    isNewlyListed(record) ? { ...record, indexedAt: now } : record,
  );
};

export type LendPendingScope = {
  chainId: number;
  core: Address;
  marketId: Hex;
  // only the rows of this account; every record of the market without it
  account?: Address;
};

const isRecordOf = (
  record: LendPendingRecord,
  { chainId, core, marketId, account }: LendPendingScope,
) =>
  record.chainId === chainId &&
  isAddressEqual(record.core, core) &&
  record.marketId.toLowerCase() === marketId.toLowerCase() &&
  (!account || isAddressEqual(record.account, account));

const isRowOf = (row: LendTransaction, account: Address) => {
  const owner = row.source === 'vault' ? row.owner : row.onBehalf;
  return !!owner && isAddressEqual(owner, account);
};

/** the rows of one transaction, as the table reads them */
export type LendPendingTransaction = { hash: string; rows: LendTransaction[] };

/** the transactions of the market the records hold, with their parsed rows */
export const getPendingTransactions = (
  records: LendPendingRecord[],
  scope: LendPendingScope,
): LendPendingTransaction[] =>
  records.flatMap((record) => {
    if (!isRecordOf(record, scope)) return [];
    const { account } = scope;
    const parsed = record.rows.map((row) => LEND_TRANSACTION_SCHEMA.parse(row));
    const rows = account
      ? parsed.filter((row) => isRowOf(row, account))
      : parsed;
    return rows.length > 0 ? [{ hash: record.hash.toLowerCase(), rows }] : [];
  });

/** the newest recent transaction of the market the indexer does not list yet */
export const getAwaitedRecord = (
  records: LendPendingRecord[],
  scope: LendPendingScope,
  now: number,
) =>
  records.find(
    (record) =>
      isRecordOf(record, scope) &&
      record.indexedAt === undefined &&
      // a time ahead of the clock is not recent: it would be awaited without end
      record.addedAt <= now &&
      now - record.addedAt < LEND_PENDING_AWAITED_MS,
  );
