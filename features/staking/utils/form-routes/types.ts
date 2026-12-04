import type { QueryClient, QueryKey } from '@tanstack/react-query';
import type { Config } from 'wagmi';
import type { z } from 'zod';

import type { MATOMO_EVENT_TYPE } from 'consts/matomo';

import type { PublicQuery } from '../chain-reads';
import type { ModalDispatchers } from '../components';
import type { AmountCheck } from '../validation';

/** chain-explicit clients: reads never depend on the wallet's chain */
export type RouteClients = {
  queryClient: QueryClient;
  wagmiConfig: Config;
};

/** one spec per form; one FormRoute per flow behind it */
export type FormRouteSpec = {
  id: string;
  /** the route is chosen by the pair alone */
  pair: object;
  values: { amount: bigint };
  /** what wallet reads need: the account and its environment */
  walletDeps: object;
  quote: object;
  /** hook-backed tools for submit: routes cannot call hooks; the run's
   * stages show in its modal */
  tools: ModalDispatchers;
  ui: object;
  info?: object;
  /** facts of the public status, shown with or without a wallet */
  publicInfo?: object;
  /** what public reads (no wallet) need beyond the clients, e.g. remote
   * config; `NoPublicEnvironment` for none */
  publicEnvironment: object;
};

export type NoPublicEnvironment = Record<never, never>;

/** what public reads (no wallet) get: quotes and status show before connecting */
export type RoutePublicDeps<S extends FormRouteSpec> = S['pair'] &
  RouteClients &
  S['publicEnvironment'];

/**
 * `contextQueryKeyDeps` is not a full query key: only what the read
 * depends on; see routeWalletContextQueryOptions
 */
export type WalletContextQuery<TData> = {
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

/** a route's Matomo events; the pair's token and chain go as dimensions */
export type RouteAnalytics<TInfo = object | undefined> = {
  /** at submit, before the wallet is asked */
  start: MATOMO_EVENT_TYPE;
  /** once the flow landed */
  finish: MATOMO_EVENT_TYPE;
  /** the amount as the finish event's value */
  withAmount?: boolean;
  /** a state the route's info reports, tracked each time it begins */
  fromInfo?: (info: TInfo) => MATOMO_EVENT_TYPE | undefined;
};

/**
 * One flow of a form. Reads shared by UI, resolver and submit: the wallet
 * context (account data), the public rate (not keyed by amount: quoting is
 * plain math on it) and an optional public status (facts that block the flow,
 * e.g. a limit). Method syntax keeps routes of any context/rate/status type
 * assignable to FormRoute<S> in a registry.
 */
export type FormRoute<
  S extends FormRouteSpec,
  TContext = unknown,
  TRate = unknown,
  TStatus = unknown,
> = {
  id: S['id'];
  ui: S['ui'];
  analytics: RouteAnalytics<S['info']>;
  matches(pair: S['pair']): boolean;
  walletContextQuery(deps: S['walletDeps']): WalletContextQuery<TContext>;
  publicRateQuery(deps: RoutePublicDeps<S>): PublicQuery<TRate>;
  /** synchronous: no read per amount */
  quote(rate: TRate, amount: bigint, pair: S['pair']): S['quote'];
  /** blocks the route whatever the wallet (e.g. off by remote config): the
   * submit says why, nothing is read */
  getUnavailableReason?(deps: RoutePublicDeps<S>): string | null;
  /** the wallet context reads it through the same query: one source */
  publicStatusQuery?(deps: RoutePublicDeps<S>): PublicQuery<TStatus>;
  /** the status as amount checks: the schema spreads them; without a wallet
   * the first failing one is the notice */
  getStatusChecks?(status: TStatus, deps: RoutePublicDeps<S>): AmountCheck[];
  getPublicInfo?(status: TStatus): S['publicInfo'];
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
