import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';
import { zeroAddress, type Address, type PublicClient } from 'viem';

import { useMainnetOnlyWagmi } from 'modules/web3';
import { publicQueryOptions, type PublicQuery } from 'modules/query';
import { earnKeys } from 'features/earn/query-keys';

import { getSTGCollectorContract, getSTGVaultContract } from '../contracts';
import { STG_COLLECTOR_CONFIG } from '../consts';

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
  queryKey: earnKeys.stg.totals(),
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
    queryKey: address
      ? earnKeys.stg.depositRequests({ account: address })
      : earnKeys.stg.depositRequests.all,
    queryFn: address
      ? async () => {
          const collector = getSTGCollectorContract(publicClientMainnet);
          const vault = getSTGVaultContract(publicClientMainnet);

          const response: CollectResult = await collector.read.collect([
            address,
            vault.address,
            STG_COLLECTOR_CONFIG,
          ]);

          return response.deposits;
        }
      : skipToken,
  });

export const useSTGTotals = () => {
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const { data, isLoading } = useQuery(
    publicQueryOptions(publicSTGTotalsQuery(publicClientMainnet)),
  );

  return { data, isLoading };
};
