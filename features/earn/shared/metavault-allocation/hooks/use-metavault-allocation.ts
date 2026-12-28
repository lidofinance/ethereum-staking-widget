import { skipToken, useQuery } from '@tanstack/react-query';

import { STRATEGY_CONSTANT } from 'modules/query';
import { earnKeys } from 'features/earn/query-keys';

import { fetchMetavaultsAllocationData } from '../apy-data/metavaults-allocation';

import type { Address } from 'viem';

export const useMetavaultAllocation = (vaultAddress?: Address) => {
  const { data, isLoading, isError } = useQuery({
    queryKey: vaultAddress
      ? earnKeys.metavaultAllocation({ vault: vaultAddress })
      : earnKeys.metavaultAllocation.all,
    queryFn: vaultAddress
      ? () => fetchMetavaultsAllocationData(vaultAddress)
      : skipToken,
    ...STRATEGY_CONSTANT,
  });

  return { data, isLoading, isError };
};
