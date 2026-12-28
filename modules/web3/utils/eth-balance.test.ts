import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { zeroAddress } from 'viem';
import { describe, expect, it, vi } from 'vitest';
import { getBalanceQueryKey } from 'wagmi/query';

import { ethBalanceQueryOptions, readEthBalance } from './eth-balance';

import type { Config } from 'wagmi';

const createClients = () => {
  const getBalance = vi.fn(async () => 5n);
  const wagmiConfig = {
    chains: [{ id: 1, nativeCurrency: { decimals: 18, symbol: 'ETH' } }],
    getClient: () => ({ getBalance }),
  } as unknown as Config;
  return { queryClient: new QueryClient(), wagmiConfig, getBalance };
};

describe('readEthBalance', () => {
  it('reads an account on a chain once while fresh', async () => {
    const { getBalance, ...clients } = createClients();
    const args = { ...clients, chainId: 1, account: zeroAddress };

    await expect(readEthBalance(args)).resolves.toBe(5n);
    await expect(readEthBalance(args)).resolves.toBe(5n);
    expect(getBalance).toHaveBeenCalledTimes(1);
  });

  it("caches under the key wagmi's useBalance reads", async () => {
    const { queryClient, wagmiConfig } = createClients();
    await readEthBalance({
      queryClient,
      wagmiConfig,
      chainId: 1,
      account: zeroAddress,
    });

    const queryKey = getBalanceQueryKey({ address: zeroAddress, chainId: 1 });
    expect(queryClient.getQueryData(queryKey)).toMatchObject({ value: 5n });
  });

  it('fails with the poll it joined after one read: the next poll is the retry', async () => {
    vi.useFakeTimers();
    try {
      const failure = new Error('rpc');
      const getBalance = vi.fn(async () => {
        throw failure;
      });
      const wagmiConfig = {
        chains: [{ id: 1, nativeCurrency: { decimals: 18, symbol: 'ETH' } }],
        getClient: () => ({ getBalance }),
      } as unknown as Config;
      // the browser's defaults: React Query retries 3 times there
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: 3 } },
      });
      const args = { chainId: 1, account: zeroAddress };
      const stopPoll = new QueryObserver(
        queryClient,
        ethBalanceQueryOptions(wagmiConfig, args),
      ).subscribe(() => {});

      const settled = readEthBalance({
        ...args,
        queryClient,
        wagmiConfig,
      }).then(
        () => 'resolved',
        (error: unknown) => error,
      );
      // no retry delay passes
      await vi.advanceTimersByTimeAsync(0);
      await expect(Promise.race([settled, 'pending'])).resolves.toBe(failure);
      expect(getBalance).toHaveBeenCalledTimes(1);
      stopPoll();
      queryClient.clear();
    } finally {
      vi.useRealTimers();
    }
  });
});
