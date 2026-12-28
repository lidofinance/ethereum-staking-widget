import { useQuery } from '@tanstack/react-query';

import { publicQueryOptions, type PublicQuery } from 'modules/query';

const APY_STALE_THRESHOLD_MS = 2 * 24 * 60 * 60 * 1000; // 2 days

export type VaultApyData = {
  apy: number;
  apyLastUpdate: number;
};

export const useVaultApy = (apyQuery: PublicQuery<VaultApyData>) => {
  const { data, isLoading } = useQuery(publicQueryOptions(apyQuery));

  const apyUpdateTimestampMs =
    data?.apyLastUpdate != null ? data.apyLastUpdate * 1000 : undefined;

  const isApyStale =
    apyUpdateTimestampMs != null &&
    Date.now() - apyUpdateTimestampMs >= APY_STALE_THRESHOLD_MS;

  return {
    apy: data?.apy,
    apyUpdateTimestampMs,
    isApyStale,
    isLoading,
  } as const;
};
