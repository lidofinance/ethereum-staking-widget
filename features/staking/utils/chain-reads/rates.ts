import type { QueryClient, QueryKey } from '@tanstack/react-query';

import { STRATEGY_LAZY } from 'consts/react-query-strategies';

/**
 * what quotes are computed from, for every amount; keyed by the rate itself,
 * shared across forms
 */
export type RateQuery<T> = {
  queryKey: QueryKey;
  queryFn: () => Promise<T>;
};

/** for a 1:1 quote: nothing to read */
export const NO_RATE: RateQuery<null> = {
  queryKey: ['none'],
  queryFn: async () => null,
};

/** polled while shown; a submit re-reads its rate before sending */
export const rateQueryOptions = <T>({ queryKey, queryFn }: RateQuery<T>) => ({
  queryKey: ['staking-rate', ...queryKey],
  queryFn,
  ...STRATEGY_LAZY,
});

/**
 * `staleTime` 0 re-reads (updating every quote shown), 'static' takes what is
 * shown
 */
export const readRate = <T>(
  queryClient: QueryClient,
  query: RateQuery<T>,
  staleTime: number | 'static' = STRATEGY_LAZY.staleTime,
) => queryClient.query({ ...rateQueryOptions(query), staleTime });
