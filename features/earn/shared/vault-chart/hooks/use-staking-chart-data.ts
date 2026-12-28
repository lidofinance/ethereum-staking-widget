import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { STRATEGY_CONSTANT, publicQueryOptions } from 'modules/query';
import { earnKeys } from 'features/earn/query-keys';

import { fetchStakingApyData } from '../apy-data/staking-apy';

export const useStakingChartData = (
  fromTimestamp: number,
  enabled: boolean,
) => {
  return useQuery({
    ...publicQueryOptions({
      queryKey: earnKeys.charts.stakingApy({ fromTimestamp }),
      queryFn: () => fetchStakingApyData(fromTimestamp),
      strategy: STRATEGY_CONSTANT,
    }),
    // Keep the old range on screen while a longer range loads
    placeholderData: keepPreviousData,
    enabled: fromTimestamp > 0 && enabled,
  });
};
