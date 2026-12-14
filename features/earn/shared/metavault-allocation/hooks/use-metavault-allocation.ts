import { useQuery } from '@tanstack/react-query';

import { STRATEGY_CONSTANT } from 'consts/react-query-strategies';
import { publicQueryOptions } from 'modules/web3';

import { fetchMetavaultsAllocationData } from '../apy-data/metavaults-allocation';

import type { Address } from 'viem';

export const useMetavaultAllocation = (vaultAddress?: Address) => {
  const { data, isLoading, isError } = useQuery({
    ...publicQueryOptions({
      queryKey: ['metavault-allocation', vaultAddress],
      queryFn: () => fetchMetavaultsAllocationData(vaultAddress),
      strategy: STRATEGY_CONSTANT,
    }),
    enabled: !!vaultAddress,
  });

  return { data, isLoading, isError };
};
