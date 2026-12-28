import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { STRATEGY_CONSTANT, publicQueryOptions } from 'modules/query';
import { earnKeys } from 'features/earn/query-keys';

import { fetchTreasuryChartData } from '../apy-data/treasury-apy';

export const useTreasuryChartData = (
  fromTimestamp: number,
  enabled: boolean,
) => {
  return useQuery({
    ...publicQueryOptions({
      queryKey: earnKeys.charts.treasuryApy({ fromTimestamp }),
      queryFn: () => fetchTreasuryChartData(fromTimestamp),
      strategy: STRATEGY_CONSTANT,
    }),
    // Keep the old range on screen while a longer range loads
    placeholderData: keepPreviousData,
    enabled: fromTimestamp > 0 && enabled,
  });
};
