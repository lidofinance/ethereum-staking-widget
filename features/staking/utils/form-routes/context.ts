import type { QueryClient } from '@tanstack/react-query';

import { config } from 'config';

import { readPublicQuery } from '../chain-reads';

import type { FormRoute, FormRouteSpec, RoutePublicDeps } from './types';

// fresh enough to validate every keystroke from cache; polled while shown
const ROUTE_CONTEXT_STALE_TIME = config.PROVIDER_POLLING_INTERVAL;
const ROUTE_CONTEXT_REFETCH_INTERVAL = config.PROVIDER_POLLING_INTERVAL * 2;

/** under `['balance']`: tx flows that refresh account reads refresh it too */
export const routeWalletContextQueryOptions = <
  S extends FormRouteSpec,
  TContext,
>(
  form: string,
  route: FormRoute<S, TContext>,
  deps: S['walletDeps'],
) => {
  const { contextQueryKeyDeps, queryFn } = route.walletContextQuery(deps);
  return {
    queryKey: [
      'balance',
      'staking-route',
      form,
      route.id,
      ...contextQueryKeyDeps,
    ],
    queryFn,
    staleTime: ROUTE_CONTEXT_STALE_TIME,
    refetchInterval: ROUTE_CONTEXT_REFETCH_INTERVAL,
  };
};

export type RouteRequester<S extends FormRouteSpec> = {
  /**
   * from cache while fresh; rejects when the read fails or there is no account
   */
  request<TContext>(
    route: FormRoute<S, TContext>,
    pair: S['pair'],
  ): Promise<TContext>;
  /**
   * on the rate the UI shows, even if stale; `fresh` re-reads it (updating the
   * UI)
   */
  requestQuote(
    route: FormRoute<S>,
    pair: S['pair'],
    amount: bigint,
    options?: { fresh?: boolean },
  ): Promise<S['quote']>;
};

type CreateRouteRequesterArgs<S extends FormRouteSpec> = {
  form: string;
  queryClient: QueryClient;
  /** throws without an account */
  getWalletDeps: (pair: S['pair']) => S['walletDeps'];
  getPublicDeps: (pair: S['pair']) => RoutePublicDeps<S>;
};

export const createRouteRequester = <S extends FormRouteSpec>({
  form,
  queryClient,
  getWalletDeps,
  getPublicDeps,
}: CreateRouteRequesterArgs<S>): RouteRequester<S> => ({
  request: async (route, pair) =>
    queryClient.query(
      routeWalletContextQueryOptions(form, route, getWalletDeps(pair)),
    ),
  requestQuote: async (route, pair, amount, { fresh = false } = {}) => {
    const rate = await readPublicQuery(
      queryClient,
      route.publicRateQuery(getPublicDeps(pair)),
      fresh ? 0 : 'static',
    );
    return route.quote(rate, amount, pair);
  },
});
