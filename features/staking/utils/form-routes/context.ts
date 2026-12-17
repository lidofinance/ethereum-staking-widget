import { config } from 'config';
import {
  BALANCE_READ_META,
  publicQueryOptions,
  readPublicQuery,
} from 'modules/query';
import { stakingKeys } from 'features/staking/query-keys';

import type { QueryClient } from '@tanstack/react-query';
import type { PublicQuery } from 'modules/query';
import type { FormRoute, FormRouteSpec, RoutePublicDeps } from './types';

// polled while shown; fresh until the next poll, so validation reads the cache
const ROUTE_CONTEXT_POLLING_INTERVAL = config.PROVIDER_POLLING_INTERVAL * 2;

type RouteWalletContextQueryOptionsArgs<S extends FormRouteSpec, TContext> = {
  form: string;
  route: FormRoute<S, TContext>;
  pair: S['pair'];
  deps: S['walletDeps'];
};

export const routeWalletContextQueryOptions = <
  S extends FormRouteSpec,
  TContext,
>({
  form,
  route,
  pair,
  deps,
}: RouteWalletContextQueryOptionsArgs<S, TContext>) => {
  const { keyInputs = [], queryFn } = route.walletContextQuery(deps);
  const { account, isAA } = deps;
  return {
    queryKey: stakingKeys.route.context({
      form,
      route: route.id,
      pair,
      account,
      isAA,
      inputs: keyInputs,
    }),
    queryFn,
    // holds the wallet's balances: refreshed after every tx
    meta: BALANCE_READ_META,
    staleTime: ROUTE_CONTEXT_POLLING_INTERVAL,
    refetchInterval: ROUTE_CONTEXT_POLLING_INTERVAL,
    // the next poll is the retry: validation and submit join a poll in
    // flight, and must wait for one read, not a chain of retries
    retry: false,
  };
};

/** a route's public status, polled while shown */
export const routeStatusQueryOptions = <T>(query: PublicQuery<T>) => ({
  ...publicQueryOptions(query),
  // the wallet context's fresh read of the status joins a poll in flight and
  // must wait for one read; that context's next poll is the retry
  retry: false,
});

export type RouteRequester<S extends FormRouteSpec> = {
  /**
   * from cache while fresh; rejects when the read fails (its own or the poll
   * in flight it joins) or there is no account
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
      routeWalletContextQueryOptions({
        form,
        route,
        pair,
        deps: getWalletDeps(pair),
      }),
    ),
  requestQuote: async (route, pair, amount, { fresh = false } = {}) => {
    const rate = route.publicRateQuery
      ? await readPublicQuery(
          queryClient,
          route.publicRateQuery(getPublicDeps(pair)),
          fresh ? 0 : 'static',
        )
      : null;
    return route.quote(rate, amount, pair);
  },
});
