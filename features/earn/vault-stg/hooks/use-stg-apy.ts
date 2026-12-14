import { useQuery } from '@tanstack/react-query';

import { STRATEGY_CONSTANT } from 'consts/react-query-strategies';
import { publicQueryOptions, type PublicQuery } from 'modules/web3';

import { fetchSTGStatsApr } from '../utils';
import { STG_QUERY_SCOPE } from '../consts';

const publicSTGApyQuery: PublicQuery<number> = {
  queryKey: [STG_QUERY_SCOPE, 'apy'],
  queryFn: fetchSTGStatsApr,
  strategy: STRATEGY_CONSTANT,
};

export const useSTGApy = () => {
  const { data, isLoading } = useQuery(publicQueryOptions(publicSTGApyQuery));

  return { apy: data, isLoading } as const;
};
