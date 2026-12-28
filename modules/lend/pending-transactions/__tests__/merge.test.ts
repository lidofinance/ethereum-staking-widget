import { getAddress } from 'viem';

import { filterPendingByTypes, mergePendingRows } from '../merge';

import type { Hash } from 'viem';
import type { LendTransaction } from '../../indexer';

const WALLET = getAddress('0x00000000000000000000000000000000000000e1');
const PAGE = { limit: 10, isWholeList: true };

const hashOf = (index: number): Hash =>
  `0x${index.toString(16).padStart(64, '0')}`;

const row = (
  index: number,
  blockTime: number,
  type = 'Borrow',
): LendTransaction => ({
  source: 'core',
  type,
  blockTime,
  assets: 1n,
  transactionHash: hashOf(index),
  caller: WALLET,
  onBehalf: WALLET,
  receiver: WALLET,
});

const pendingOf = (...rows: LendTransaction[]) => [
  { hash: rows[0].transactionHash as string, rows },
];

describe('mergePendingRows', () => {
  it('returns the listed rows when nothing is pending', () => {
    const listed = [row(1, 100)];

    expect(mergePendingRows(listed, [], PAGE)).toBe(listed);
  });

  it('shows the pending rows of an empty list', () => {
    expect(mergePendingRows([], pendingOf(row(1, 100)), PAGE)).toEqual([
      row(1, 100),
    ]);
  });

  it('leaves out a pending transaction the indexer lists', () => {
    const listed = [row(1, 100)];

    expect(mergePendingRows(listed, pendingOf(row(1, 100)), PAGE)).toBe(listed);
  });

  it('returns the listed rows when they carry no hashes', () => {
    const listed = [{ ...row(1, 100), transactionHash: undefined }];

    expect(mergePendingRows(listed, pendingOf(row(2, 200)), PAGE)).toBe(listed);
  });

  it('orders by time, a pending row first within a second', () => {
    const listed = [row(1, 300), row(2, 200), row(3, 100)];
    const pending = [...pendingOf(row(4, 200)), ...pendingOf(row(5, 150))];

    expect(
      mergePendingRows(listed, pending, PAGE).map(
        ({ transactionHash }) => transactionHash,
      ),
    ).toEqual([hashOf(1), hashOf(4), hashOf(2), hashOf(5), hashOf(3)]);
  });

  it('leaves out a pending row older than a page with more rows after it', () => {
    const listed = [row(1, 300), row(2, 200)];
    const page = { limit: 2, isWholeList: false };

    expect(mergePendingRows(listed, pendingOf(row(3, 100)), page)).toBe(listed);
    expect(mergePendingRows(listed, pendingOf(row(3, 200)), page)).toBe(listed);
  });

  it('keeps an older pending row when the page is the whole list', () => {
    const listed = [row(1, 300)];

    expect(mergePendingRows(listed, pendingOf(row(2, 100)), PAGE)).toEqual([
      row(1, 300),
      row(2, 100),
    ]);
  });

  it('keeps the page within its size', () => {
    const listed = [row(1, 300), row(2, 200)];
    const page = { limit: 2, isWholeList: false };

    expect(mergePendingRows(listed, pendingOf(row(3, 400)), page)).toEqual([
      row(3, 400),
      row(1, 300),
    ]);
  });
});

describe('filterPendingByTypes', () => {
  const pending = pendingOf(row(1, 100, 'Repay'), row(1, 100, 'Borrow'));

  it('keeps every row without a filter', () => {
    expect(filterPendingByTypes(pending, [])).toBe(pending);
  });

  it('keeps the rows of the types and drops a transaction left without rows', () => {
    expect(filterPendingByTypes(pending, ['Repay'])).toEqual([
      { hash: hashOf(1), rows: [row(1, 100, 'Repay')] },
    ]);
    expect(filterPendingByTypes(pending, ['Supply'])).toEqual([]);
  });
});
