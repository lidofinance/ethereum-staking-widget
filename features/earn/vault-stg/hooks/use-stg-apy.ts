import { useQuery } from '@tanstack/react-query';

import {
  STRATEGY_CONSTANT,
  publicQueryOptions,
  type PublicQuery,
} from 'modules/query';
import { earnKeys } from 'features/earn/query-keys';

import { fetchSTGStatsApr } from '../utils';

const publicSTGApyQuery: PublicQuery<number> = {
  queryKey: earnKeys.stg.apy(),
  queryFn: fetchSTGStatsApr,
  strategy: STRATEGY_CONSTANT,
};

export const useSTGApy = () => {
  const { data, isLoading } = useQuery(publicQueryOptions(publicSTGApyQuery));

  return { apy: data, isLoading } as const;
};
