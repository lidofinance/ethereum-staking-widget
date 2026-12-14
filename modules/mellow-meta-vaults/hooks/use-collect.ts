import { queryOptions, useQuery } from '@tanstack/react-query';
import invariant from 'tiny-invariant';
import { zeroAddress, type Address } from 'viem';

import { publicQueryOptions, type PublicQuery } from 'modules/web3';

import { COLLECTOR_CONFIG, MELLOW_VAULTS_QUERY_SCOPE } from '../consts';

import type { CollectorContract, VaultContract } from '../types/contracts';

// The ABI has two collect() overloads, so viem cannot infer the result.
// Only the fields read here
type CollectResult = {
  totalBase: bigint;
  totalUSD: bigint;
  timestamp: bigint;
  deposits: RequestInfo[];
};

type RequestInfo = {
  queue: Address;
  asset: Address;
  shares: bigint; // claimable shares
  assets: bigint;
  eta: bigint;
  timestamp: bigint;
};

type CollectContracts = {
  collector: CollectorContract;
  vault: VaultContract;
};

type VaultTotals = {
  collectorTimestamp: bigint;
  totalTvlWei: bigint;
  totalTvlUsd: bigint;
};

/** the vault TVL and its report time, the same for every account */
const publicVaultTotalsQuery = ({
  collector,
  vault,
}: CollectContracts): PublicQuery<VaultTotals> => ({
  queryKey: [
    MELLOW_VAULTS_QUERY_SCOPE,
    'totals',
    collector.address,
    vault.address,
  ],
  queryFn: async () => {
    // collect() needs an account. The zero address gives the vault totals only
    const response: CollectResult = await collector.read.collect([
      zeroAddress,
      vault.address,
      COLLECTOR_CONFIG,
    ]);

    return {
      collectorTimestamp: response.timestamp,
      totalTvlWei: response.totalBase,
      totalTvlUsd: response.totalUSD,
    };
  },
});

/** the account's deposit requests in the vault queues */
export const depositRequestsQueryOptions = (
  { collector, vault }: CollectContracts,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: [
      MELLOW_VAULTS_QUERY_SCOPE,
      'deposit-requests',
      collector.address,
      vault.address,
      { address },
    ] as const,
    queryFn: async () => {
      invariant(address, 'needs an account');

      const response: CollectResult = await collector.read.collect([
        address,
        vault.address,
        COLLECTOR_CONFIG,
      ]);

      return response.deposits;
    },
  });

export const useVaultTotals = (contracts: CollectContracts) => {
  const { data, isLoading } = useQuery(
    publicQueryOptions(publicVaultTotalsQuery(contracts)),
  );

  return { data, isLoading };
};
