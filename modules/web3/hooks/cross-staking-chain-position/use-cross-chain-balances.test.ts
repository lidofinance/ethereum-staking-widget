import { describe, expect, it } from 'vitest';

import { isAwaitingChainReads } from './use-cross-chain-balances';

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
