import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { STRATEGY_CONSTANT } from 'consts/react-query-strategies';
import { publicQueryOptions } from 'modules/web3';

import { fetchTreasuryChartData } from '../apy-data/treasury-apy';
import { TREASURY_CHART_QUERY_SCOPE } from '../consts';

export const useTreasuryChartData = (
  fromTimestamp: number,
  enabled: boolean,
) => {
  return useQuery({
    ...publicQueryOptions({
      queryKey: [TREASURY_CHART_QUERY_SCOPE, 'chart-data', fromTimestamp],
      queryFn: () => fetchTreasuryChartData(fromTimestamp),
      strategy: STRATEGY_CONSTANT,
    }),
    // Keep the old range on screen while a longer range loads
    placeholderData: keepPreviousData,
    enabled: fromTimestamp > 0 && enabled,
  });
};
