import { useQuery } from '@tanstack/react-query';
import { STRATEGY_CONSTANT } from 'consts/react-query-strategies';
import { fetchSTGStatsApr } from '../utils';
import { STG_QUERY_SCOPE } from '../consts';

export const useSTGApy = () => {
  const { data, isLoading } = useQuery({
    queryKey: [STG_QUERY_SCOPE, 'apy'],
    ...STRATEGY_CONSTANT,
    queryFn: fetchSTGStatsApr,
  });

  return { apy: data, isLoading } as const;
};
