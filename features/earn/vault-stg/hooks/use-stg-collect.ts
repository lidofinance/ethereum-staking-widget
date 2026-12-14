import { queryOptions, useQuery } from '@tanstack/react-query';
import invariant from 'tiny-invariant';
import { zeroAddress, type Address, type PublicClient } from 'viem';

import {
  publicQueryOptions,
  useMainnetOnlyWagmi,
  type PublicQuery,
} from 'modules/web3';

import { getSTGCollectorContract, getSTGVaultContract } from '../contracts';
import { STG_COLLECTOR_CONFIG, STG_QUERY_SCOPE } from '../consts';

// The ABI has two collect() overloads, so viem cannot infer the result.
// Only the fields read here
type CollectResult = {
  totalBase: bigint;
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

type STGTotals = {
  collectorTimestamp: bigint;
  totalTvlWei: bigint;
};

/** the STG vault TVL and its report time, the same for every account */
const publicSTGTotalsQuery = (
  publicClientMainnet: PublicClient,
): PublicQuery<STGTotals> => ({
  queryKey: [STG_QUERY_SCOPE, 'totals'],
  queryFn: async () => {
    const collector = getSTGCollectorContract(publicClientMainnet);
    const vault = getSTGVaultContract(publicClientMainnet);

    // collect() needs an account. The zero address gives the vault totals only
    const response: CollectResult = await collector.read.collect([
      zeroAddress,
      vault.address,
      STG_COLLECTOR_CONFIG,
    ]);

    return {
      collectorTimestamp: response.timestamp,
      totalTvlWei: response.totalBase,
    };
  },
});

/** the account's deposit requests in the STG queues */
export const stgDepositRequestsQueryOptions = (
  publicClientMainnet: PublicClient,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: [STG_QUERY_SCOPE, 'deposit-requests', { address }] as const,
    queryFn: async () => {
      invariant(address, 'needs an account');
      const collector = getSTGCollectorContract(publicClientMainnet);
      const vault = getSTGVaultContract(publicClientMainnet);

      const response: CollectResult = await collector.read.collect([
        address,
        vault.address,
        STG_COLLECTOR_CONFIG,
      ]);

      return response.deposits;
    },
  });

export const useSTGTotals = () => {
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const { data, isLoading } = useQuery(
    publicQueryOptions(publicSTGTotalsQuery(publicClientMainnet)),
  );

  return { data, isLoading };
};
