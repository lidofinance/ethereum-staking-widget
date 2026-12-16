import { getBalanceQueryOptions } from 'wagmi/query';

import { config } from 'config';

import type { QueryClient } from '@tanstack/react-query';
import type { Address } from 'viem';
import type { Config } from 'wagmi';

type EthBalanceQueryArgs = {
  account: Address | undefined;
  chainId: number;
};

/**
 * the cache entry wagmi's `useBalance` reads, one per account and chain;
 * fresh for less than a poll, so a polled read gets a new balance
 */
export const ethBalanceQueryOptions = (
  wagmiConfig: Config,
  { account, chainId }: EthBalanceQueryArgs,
) => ({
  ...getBalanceQueryOptions(wagmiConfig, { address: account, chainId }),
  staleTime: config.PROVIDER_POLLING_INTERVAL,
  refetchInterval: config.PROVIDER_POLLING_INTERVAL,
  // the next poll is the retry: a tx context reading this entry joins a
  // poll in flight and must wait for one read, not a chain of retries
  retry: false,
});

type ReadEthBalanceArgs = {
  queryClient: QueryClient;
  wagmiConfig: Config;
  chainId: number;
  account: Address;
};

export const readEthBalance = async ({
  queryClient,
  wagmiConfig,
  chainId,
  account,
}: ReadEthBalanceArgs) => {
  const { value } = await queryClient.query(
    ethBalanceQueryOptions(wagmiConfig, { account, chainId }),
  );
  return value;
};
