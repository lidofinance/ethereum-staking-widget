import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { STRATEGY_CONSTANT } from 'consts/react-query-strategies';
import { publicQueryOptions } from 'modules/web3';

import { fetchStakingApyData } from '../apy-data/staking-apy';
import { STAKING_CHART_QUERY_SCOPE } from '../consts';

export const useStakingChartData = (
  fromTimestamp: number,
  enabled: boolean,
) => {
  return useQuery({
    ...publicQueryOptions({
      queryKey: [STAKING_CHART_QUERY_SCOPE, 'chart-data', fromTimestamp],
      queryFn: () => fetchStakingApyData(fromTimestamp),
      strategy: STRATEGY_CONSTANT,
    }),
    // Keep the old range on screen while a longer range loads
    placeholderData: keepPreviousData,
    enabled: fromTimestamp > 0 && enabled,
  });
};
