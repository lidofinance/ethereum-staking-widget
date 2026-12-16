import { QueryClient } from '@tanstack/react-query';
import { zeroAddress } from 'viem';
import { describe, expect, it, vi } from 'vitest';
import { getBalanceQueryKey } from 'wagmi/query';

import { readEthBalance } from './eth-balance';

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
});
