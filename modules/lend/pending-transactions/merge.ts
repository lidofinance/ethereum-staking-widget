import { getTransactionHashes } from './records';

import type { LendTransaction } from '../indexer';
import type { LendPendingTransaction } from './records';

/** the pending rows a type filter keeps; indexer action names, none keeps all */
export const filterPendingByTypes = (
  pending: LendPendingTransaction[],
  types: readonly string[],
): LendPendingTransaction[] =>
  types.length === 0
    ? pending
    : pending.flatMap(({ hash, rows }) => {
        const kept = rows.filter(({ type }) => types.includes(type));
        return kept.length > 0 ? [{ hash, rows: kept }] : [];
      });

/** the first page of the indexer's list */
export type LendFirstPage = {
  limit: number;
  // the page holds every row of the list
  isWholeList: boolean;
};

/**
 * The first page with the pending rows the indexer does not list yet, newest
 * first. A pending row older than the last row of a page that has more after
 * it may be listed on a later page, so it is left out. The page keeps its size.
 */
export const mergePendingRows = (
  listed: LendTransaction[],
  pending: LendPendingTransaction[],
  { limit, isWholeList }: LendFirstPage,
): LendTransaction[] => {
  if (pending.length === 0) return listed;
  // without hashes a pending row cannot be told from its listed twin
  if (listed.length > 0 && !listed.some((row) => row.transactionHash)) {
    return listed;
  }
  const listedHashes = getTransactionHashes(listed);
  const oldestListed = isWholeList ? undefined : listed.at(-1);
  const unlisted = pending
    .filter(({ hash }) => !listedHashes.has(hash))
    .flatMap(({ rows }) => rows)
    .filter((row) => !oldestListed || row.blockTime > oldestListed.blockTime)
    .sort((a, b) => b.blockTime - a.blockTime);
  if (unlisted.length === 0) return listed;

  const merged: LendTransaction[] = [];
  let nextUnlisted = 0;
  for (const row of listed) {
    // a pending row of the same second goes first
    while (
      nextUnlisted < unlisted.length &&
      unlisted[nextUnlisted].blockTime >= row.blockTime
    ) {
      merged.push(unlisted[nextUnlisted++]);
    }
    merged.push(row);
  }
  return [...merged, ...unlisted.slice(nextUnlisted)].slice(0, limit);
};
