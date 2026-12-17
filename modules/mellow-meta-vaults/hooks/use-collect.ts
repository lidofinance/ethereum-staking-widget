import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';
import { zeroAddress, type Address } from 'viem';

import { publicQueryOptions, type PublicQuery } from 'modules/query';
import { mellowMetaVaultsKeys } from 'modules/mellow-meta-vaults/query-keys';

import { COLLECTOR_CONFIG } from '../consts';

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
  queryKey: mellowMetaVaultsKeys.totals({
    collector: collector.address,
    vault: vault.address,
  }),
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
    queryKey: address
      ? mellowMetaVaultsKeys.depositRequests({
          collector: collector.address,
          vault: vault.address,
          account: address,
        })
      : mellowMetaVaultsKeys.depositRequests.all,
    queryFn: address
      ? async () => {
          const response: CollectResult = await collector.read.collect([
            address,
            vault.address,
            COLLECTOR_CONFIG,
          ]);

          return response.deposits;
        }
      : skipToken,
  });

export const useVaultTotals = (contracts: CollectContracts) => {
  const { data, isLoading } = useQuery(
    publicQueryOptions(publicVaultTotalsQuery(contracts)),
  );

  return { data, isLoading };
};
