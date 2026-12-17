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

/** a route whose quote needs no read */
const NO_READ_RATE: RateState = { data: null, isLoading: false };

/**
 * `quote` is undefined without an amount or a rate yet; keep `entries` memoized
 */
export const useRouteQuotes = <S extends FormRouteSpec>(
  routing: FormRouting<S>,
  entries: readonly RouteQuoteEntry<S>[],
  amount: bigint | null,
) => {
  const rates = useQueries({
    queries: entries.flatMap(
      ({ route, pair }) => routing.publicRateQueryOptions(route, pair) ?? [],
    ),
    combine: toRateStates,
  });

  return useMemo(() => {
    let readIndex = 0;
    return entries.map(({ route, pair }) => {
      const rate = route.publicRateQuery ? rates[readIndex++] : NO_READ_RATE;
      const hasAmount = amount !== null && amount > 0n;
      return {
        route,
        quote:
          hasAmount && rate?.data !== undefined
            ? route.quote(rate.data, amount, pair)
            : undefined,
        isLoading: hasAmount && !!rate?.isLoading,
      };
    });
  }, [entries, rates, amount]);
};
