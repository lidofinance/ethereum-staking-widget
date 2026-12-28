import { describe, expect, it } from 'vitest';

import {
  isAwaitingChainReads,
  getMissingSlots,
} from './use-cross-chain-balances';
import { getPositionSlots } from './token-list';

const loaded = { data: [1n], isLoading: false, failureCount: 0 };
const firstRead = { data: undefined, isLoading: true, failureCount: 0 };
const retrying = { data: undefined, isLoading: true, failureCount: 1 };

describe('isAwaitingChainReads', () => {
  it("waits on a chain's first read", () => {
    expect(isAwaitingChainReads([loaded, firstRead])).toBe(true);
  });

  it('drops a chain that retries once another chain has data', () => {
    expect(isAwaitingChainReads([loaded, retrying])).toBe(false);
  });

  it('waits on retries while no chain has data', () => {
    expect(isAwaitingChainReads([retrying, retrying])).toBe(true);
  });

  it('is done once every chain read', () => {
    expect(isAwaitingChainReads([loaded, loaded])).toBe(false);
  });
});

describe('getMissingSlots', () => {
  const [first, second] = getPositionSlots([1]);
  const [other] = getPositionSlots([10]);
  const chains = [{ slots: [first, second] }, { slots: [other] }];

  it('is empty once every balance is read, zeros included', () => {
    expect(
      getMissingSlots([{ data: [0n, 1n] }, { data: [0n] }], chains),
    ).toEqual([]);
  });

  it('names a whole chain or a single balance that was not read', () => {
    expect(
      getMissingSlots([{ data: [0n, 1n] }, { data: undefined }], chains),
    ).toEqual([other]);
    expect(
      getMissingSlots([{ data: [0n, undefined] }, { data: [0n] }], chains),
    ).toEqual([second]);
  });
});
