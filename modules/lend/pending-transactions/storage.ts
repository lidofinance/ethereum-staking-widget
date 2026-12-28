import { useMemo } from 'react';

import {
  useLocalStorage,
  writeLocalStorage,
} from 'shared/hooks/use-local-storage';

import {
  addPendingRecord,
  markIndexedRecords,
  readPendingRecords,
  type LendPendingRecord,
} from './records';

const STORAGE_KEY = 'lido-lend-pending-transactions-v1';
// one array, so the hook does not read the storage again on every render
const NO_RECORDS: unknown[] = [];

const readStoredRecords = (): LendPendingRecord[] => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? readPendingRecords(JSON.parse(stored), Date.now()) : [];
  } catch {
    // no storage or not JSON: nothing is kept
    return [];
  }
};

const writeStoredRecords = (records: LendPendingRecord[]) => {
  try {
    writeLocalStorage(STORAGE_KEY, records);
    return true;
  } catch (error) {
    console.warn('[lend] pending transactions were not saved', error);
    return false;
  }
};

/** keeps the record; the table shows its rows until the indexer lists them */
export const savePendingRecord = (record: LendPendingRecord) =>
  writeStoredRecords(addPendingRecord(readStoredRecords(), record, Date.now()));

/** stamps the records the indexer lists; true when a record changed */
export const markPendingRecordsIndexed = (
  listedHashes: ReadonlySet<string>,
): boolean => {
  if (listedHashes.size === 0) return false;
  const marked = markIndexedRecords(
    readStoredRecords(),
    listedHashes,
    Date.now(),
  );
  return !!marked && writeStoredRecords(marked);
};

/** the kept records, following every tab */
export const useLendPendingRecords = (): LendPendingRecord[] => {
  const [stored] = useLocalStorage<unknown>(STORAGE_KEY, NO_RECORDS);
  return useMemo(() => readPendingRecords(stored, Date.now()), [stored]);
};
