import type { QueryClient, QueryKey } from '@tanstack/react-query';

import { STRATEGY_LAZY } from 'consts/react-query-strategies';

/** a read that needs no wallet (a rate, a limit); keyed by what it reads, shared across forms */
export type PublicQuery<T> = {
  queryKey: QueryKey;
  queryFn: () => Promise<T>;
};

/** polled while shown */
export const publicQueryOptions = <T>({
  queryKey,
  queryFn,
}: PublicQuery<T>) => ({
  queryKey: ['staking-public', ...queryKey],
  queryFn,
  ...STRATEGY_LAZY,
});

/** `staleTime` 0 re-reads (updating what is shown), 'static' takes what is shown */
export const readPublicQuery = <T>(
  queryClient: QueryClient,
  query: PublicQuery<T>,
  staleTime: number | 'static' = STRATEGY_LAZY.staleTime,
) => queryClient.query({ ...publicQueryOptions(query), staleTime });

/** for a wallet context: read anew, what is shown updates with it */
export const readFreshPublicQuery = <T>(
  queryClient: QueryClient,
  query: PublicQuery<T>,
) => readPublicQuery(queryClient, query, 0);
