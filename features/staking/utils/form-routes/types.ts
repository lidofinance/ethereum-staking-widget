import type { QueryClient, QueryKey } from '@tanstack/react-query';
import type { Config } from 'wagmi';
import type { z } from 'zod';

import type { RateQuery } from '../chain-reads';
import type { ModalDispatchers } from '../components';

/** chain-explicit clients: reads never depend on the wallet's chain */
export type RoutePublicEnvironment = {
  queryClient: QueryClient;
  wagmiConfig: Config;
};

/** one spec per form; one FormRoute per flow behind it */
export type FormRouteSpec = {
  id: string;
  /** the route is chosen by the pair alone */
  pair: object;
  values: { amount: bigint };
  deps: object;
  quote: object;
  /** hook-backed tools for submit: routes cannot call hooks; the run's
   * stages show in its modal */
  tools: ModalDispatchers;
  ui: object;
  info?: object;
};

/** no account: quotes show before connecting */
export type RouteQuoteDeps<S extends FormRouteSpec> = S['pair'] &
  RoutePublicEnvironment;

/**
 * `contextQueryKeyDeps` is not a full query key: only what the read
 * depends on; see routeContextQueryOptions
 */
export type RouteQuery<TData> = {
  contextQueryKeyDeps: QueryKey;
  queryFn: () => Promise<TData>;
};

export type RouteSubmissionBase<S extends FormRouteSpec> = {
  /** the quote the user saw, for exactly the submitted amount */
  quote: S['quote'];
  /** bypasses the cache: the same amount on a fresh rate */
  refreshQuote: () => Promise<S['quote']>;
  /** submits again through validation (a modal's Try again) */
  retry: () => void;
};

export type RouteSubmission<
  S extends FormRouteSpec,
  TContext,
> = RouteSubmissionBase<S> & {
  context: TContext;
};

export type RouteSubmitResult<S extends FormRouteSpec> = {
  /** the form resets */
  isSuccess: boolean;
  /** where a partly done flow left the funds (WETH unwrapped to ETH) */
  nextValues?: Partial<S['values']>;
};

/**
 * One flow of a form. Two reads, shared by UI, resolver and submit:
 * context (account data, needs a wallet) and rate (public, not keyed by
 * amount: quoting is plain math on it). Method syntax keeps routes of any
 * context/rate type assignable to FormRoute<S> in a registry.
 */
export type FormRoute<
  S extends FormRouteSpec,
  TContext = unknown,
  TRate = unknown,
> = {
  id: S['id'];
  ui: S['ui'];
  matches(pair: S['pair']): boolean;
  contextQuery(deps: S['deps']): RouteQuery<TContext>;
  rateQuery(deps: RouteQuoteDeps<S>): RateQuery<TRate>;
  /** synchronous: no read per amount */
  quote(rate: TRate, amount: bigint, pair: S['pair']): S['quote'];
  getMaxAmount(context: TContext, pair: S['pair']): bigint;
  /** plain facts for the UI, so the context stays the route's own */
  getInfo?(
    context: TContext,
    pair: S['pair'],
    amount: bigint | null,
  ): S['info'];
  /** only the first issue is reported */
  getSchema(context: TContext, pair: S['pair']): z.ZodType;
  submit(
    values: S['values'],
    submission: RouteSubmission<S, TContext>,
    tools: S['tools'],
  ): Promise<RouteSubmitResult<S>>;
};
