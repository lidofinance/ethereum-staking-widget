import { useMemo } from 'react';
import { useQueries, type UseQueryResult } from '@tanstack/react-query';

import type { FormRouting } from './routing';
import type { FormRoute, FormRouteSpec } from './types';

export type RouteQuoteEntry<S extends FormRouteSpec> = {
  route: FormRoute<S>;
  pair: S['pair'];
};

type RateState = Pick<UseQueryResult, 'data' | 'isLoading'>;

// module-level: keeps the combined result's identity while the rates hold
const toRateStates = (results: UseQueryResult[]): RateState[] =>
  results.map(({ data, isLoading }) => ({ data, isLoading }));

/**
 * `quote` is undefined without an amount or a rate yet; keep `entries` memoized
 */
export const useRouteQuotes = <S extends FormRouteSpec>(
  routing: FormRouting<S>,
  entries: readonly RouteQuoteEntry<S>[],
  amount: bigint | null,
) => {
  const rates = useQueries({
    queries: entries.map(({ route, pair }) =>
      routing.publicRateQueryOptions(route, pair),
    ),
    combine: toRateStates,
  });

  return useMemo(
    () =>
      entries.map(({ route, pair }, index) => {
        const rate = rates[index];
        const hasAmount = amount !== null && amount > 0n;
        return {
          route,
          quote:
            hasAmount && rate?.data !== undefined
              ? route.quote(rate.data, amount, pair)
              : undefined,
          isLoading: hasAmount && !!rate?.isLoading,
        };
      }),
    [entries, rates, amount],
  );
};
