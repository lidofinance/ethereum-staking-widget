import { STRATEGY_LAZY } from 'consts/react-query-strategies';

import type { QueryClient, QueryKey } from '@tanstack/react-query';

type PublicQueryStrategy = {
  staleTime: number;
  refetchOnWindowFocus: boolean;
  refetchOnReconnect: boolean;
  refetchInterval: number | false;
};

/** a read that needs no wallet (a rate, a limit); keyed by what it reads, shared across forms */
export type PublicQuery<T> = {
  queryKey: QueryKey;
  queryFn: () => Promise<T>;
  /** how often the value changes, `STRATEGY_LAZY` if not set */
  strategy?: PublicQueryStrategy;
};

/** the cache key of a public read; a prefix of it refetches all reads under it */
export const publicQueryKey = (queryKey: QueryKey): QueryKey => [
  'public',
  ...queryKey,
];

/** polled while shown */
export const publicQueryOptions = <T>({
  queryKey,
  queryFn,
  strategy = STRATEGY_LAZY,
}: PublicQuery<T>) => ({
  queryKey: publicQueryKey(queryKey),
  queryFn,
  ...strategy,
});

/** `staleTime` 0 re-reads (updating what is shown), 'static' takes what is shown */
export const readPublicQuery = <T>(
  queryClient: QueryClient,
  query: PublicQuery<T>,
  staleTime: number | 'static' = (query.strategy ?? STRATEGY_LAZY).staleTime,
) => queryClient.query({ ...publicQueryOptions(query), staleTime });

/** for a wallet context: read anew, what is shown updates with it */
export const readFreshPublicQuery = <T>(
  queryClient: QueryClient,
  query: PublicQuery<T>,
) => readPublicQuery(queryClient, query, 0);
