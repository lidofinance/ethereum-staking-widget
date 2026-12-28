import { useMemo } from 'react';
import invariant from 'tiny-invariant';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useConfig } from 'wagmi';

import { runGuardedSubmit } from 'shared/transaction-stage-modal';
import { useFormControllerRetry } from 'shared/hook-form/form-controller';
import { weiToEth } from 'utils/weiToEth';
import { publicQueryOptions } from 'modules/query';

import { useStakeFeatureState } from '../feature-switch';
import {
  createRouteRequester,
  routeStatusQueryOptions,
  routeWalletContextQueryOptions,
  type RouteRequester,
} from './context';

import type { EventSubscription } from 'utils/event-subscription';
import type { StakeFeaturePart } from 'config/external-config';
import type {
  FormRoute,
  FormRouteSpec,
  NoPublicEnvironment,
  RouteClients,
  RoutePublicDeps,
  RouteSubmitResult,
} from './types';

/**
 * one constant per form; its hooks run in useFormRouting, keep their results
 * memoized
 */
export type FormRoutingConfig<S extends FormRouteSpec, TWalletEnvironment> = {
  name: string;
  /** the part of staking it is: switched off remotely, the form reads and
   * submits nothing */
  feature: StakeFeaturePart;
  pairFields: readonly (keyof S['pair'] & string)[];
  resolve: (pair: S['pair']) => FormRoute<S> | null;
  /** submit needs the wallet on this chain */
  chainOf: (pair: S['pair']) => number;
  /** the token the analytics report the flow with */
  tokenOf: (pair: S['pair']) => string;
  /** hook; what public reads need beyond the clients, keep it memoized */
  usePublicEnvironment: () => S['publicEnvironment'];
  /** hook; null without an account */
  useWalletEnvironment: () => TWalletEnvironment | null;
  /** hook; null without an account */
  useSubmitTools: () => S['tools'] | null;
  toWalletDeps: (
    pair: S['pair'],
    environment: RouteClients & S['publicEnvironment'] & TWalletEnvironment,
  ) => S['walletDeps'];
  /** default: the amount itself (ETH-like tokens) */
  amountInEth?: (
    amount: bigint | null,
    quote: S['quote'] | undefined,
  ) => bigint | null;
  /** refetched after a submit, besides the account reads */
  alsoRefetchAfterSubmit?: readonly QueryKey[];
};

/** shared by the resolver, UI and submit */
export type FormRouting<S extends FormRouteSpec> = {
  name: string;
  /** the form's part of staking is off remotely: why; none while on */
  disabledReason?: string;
  /** why the route cannot run, whatever the wallet: the form switched off or
   * the route unavailable; none while it can */
  blockedReasonOf: (route: FormRoute<S>, pair: S['pair']) => string | undefined;
  pairFields: readonly (keyof S['pair'] & string)[];
  resolve: (pair: S['pair']) => FormRoute<S> | null;
  chainOf: (pair: S['pair']) => number;
  tokenOf: (pair: S['pair']) => string;
  toPair: (values: Pick<S['values'], keyof S['pair']>) => S['pair'];
  hasWallet: boolean;
  /** null without an account */
  getWalletDeps: (pair: S['pair']) => S['walletDeps'] | null;
  /** null without an account */
  walletContextQueryOptions: (
    route: FormRoute<S>,
    pair: S['pair'],
  ) => ReturnType<typeof routeWalletContextQueryOptions> | null;
  /** null for a route whose quote needs no read */
  publicRateQueryOptions: (
    route: FormRoute<S>,
    pair: S['pair'],
  ) => (ReturnType<typeof publicQueryOptions> & { enabled: boolean }) | null;
  /** null for a route without a status */
  publicStatusQueryOptions: (
    route: FormRoute<S>,
    pair: S['pair'],
  ) =>
    (ReturnType<typeof routeStatusQueryOptions> & { enabled: boolean }) | null;
  getPublicDeps: (pair: S['pair']) => RoutePublicDeps<S>;
  amountInEth: (
    amount: bigint | null,
    quote: S['quote'] | undefined,
  ) => bigint | null;
  requester: RouteRequester<S>;
  /** runs the route with the quote the user saw for exactly this amount */
  submit: (values: S['values']) => Promise<RouteSubmitResult<S>>;
  /** fired by submit's `retry`; the form controller submits on it */
  retryEvent: EventSubscription;
};

const amountIsEth = (amount: bigint | null) => amount;

const NO_PUBLIC_ENVIRONMENT: NoPublicEnvironment = {};

/** `usePublicEnvironment` of a form whose public reads need only the clients */
export const useNoPublicEnvironment = () => NO_PUBLIC_ENVIRONMENT;

export const useFormRouting = <S extends FormRouteSpec, TWalletEnvironment>(
  config: FormRoutingConfig<S, TWalletEnvironment>,
): FormRouting<S> => {
  const queryClient = useQueryClient();
  const wagmiConfig = useConfig();
  const publicEnvironment = config.usePublicEnvironment();
  const walletEnvironment = config.useWalletEnvironment();
  const tools = config.useSubmitTools();
  const { retryEvent, retryFire } = useFormControllerRetry();
  const { disabledReason } = useStakeFeatureState(config.feature);

  return useMemo(() => {
    const { name, pairFields } = config;
    const clients: RouteClients = { queryClient, wagmiConfig };
    const toPair = (values: Pick<S['values'], keyof S['pair']>) =>
      Object.fromEntries(
        pairFields.map((field) => [field, values[field]]),
      ) as S['pair'];
    const getWalletDeps = (pair: S['pair']) =>
      walletEnvironment
        ? config.toWalletDeps(pair, {
            ...clients,
            ...publicEnvironment,
            ...walletEnvironment,
          })
        : null;
    const getPublicDeps = (pair: S['pair']): RoutePublicDeps<S> => ({
      ...pair,
      ...clients,
      ...publicEnvironment,
    });
    const blockedReasonOf = (route: FormRoute<S>, pair: S['pair']) =>
      disabledReason ??
      route.getUnavailableReason?.(getPublicDeps(pair)) ??
      undefined;

    const requester = createRouteRequester<S>({
      form: name,
      queryClient,
      getWalletDeps: (pair) => {
        const deps = getWalletDeps(pair);
        invariant(deps, 'a route context needs its environment');
        return deps;
      },
      getPublicDeps,
    });

    const submit = async (
      values: S['values'],
    ): Promise<RouteSubmitResult<S>> => {
      const pair = toPair(values);
      const route = config.resolve(pair);
      invariant(route, 'validated values must have a route');
      invariant(tools, 'submit needs its tools');
      invariant(!blockedReasonOf(route, pair), `${name} route is blocked`);
      const { amount } = values;
      return runGuardedSubmit(
        {
          name,
          chainId: config.chainOf(pair),
          wagmiConfig,
          queryClient,
          startRun: tools.startTransactionRun,
          analytics: {
            start: route.analytics.start,
            finish: route.analytics.finish,
            token: config.tokenOf(pair),
            finishValue: route.analytics.withAmount
              ? weiToEth(amount)
              : undefined,
          },
          alsoRefetch: config.alsoRefetchAfterSubmit,
        },
        async () => {
          const [context, quote] = await Promise.all([
            requester.request(route, pair),
            requester.requestQuote(route, pair, amount),
          ]);
          return route.submit(
            values,
            {
              context,
              quote,
              refreshQuote: () =>
                requester.requestQuote(route, pair, amount, { fresh: true }),
              retry: () => void retryFire(),
            },
            tools,
          );
        },
      );
    };

    return {
      name,
      disabledReason,
      pairFields,
      resolve: config.resolve,
      chainOf: config.chainOf,
      tokenOf: config.tokenOf,
      toPair,
      blockedReasonOf,
      hasWallet: !!walletEnvironment,
      getWalletDeps,
      getPublicDeps,
      walletContextQueryOptions: (route, pair) => {
        const deps = blockedReasonOf(route, pair) ? null : getWalletDeps(pair);
        return deps
          ? routeWalletContextQueryOptions({ form: name, route, pair, deps })
          : null;
      },
      publicRateQueryOptions: (route, pair) =>
        route.publicRateQuery
          ? {
              ...publicQueryOptions(route.publicRateQuery(getPublicDeps(pair))),
              enabled: !blockedReasonOf(route, pair),
            }
          : null,
      publicStatusQueryOptions: (route, pair) =>
        route.publicStatusQuery
          ? {
              ...routeStatusQueryOptions(
                route.publicStatusQuery(getPublicDeps(pair)),
              ),
              enabled: !blockedReasonOf(route, pair),
            }
          : null,
      amountInEth: config.amountInEth ?? amountIsEth,
      requester,
      submit,
      retryEvent,
    };
  }, [
    config,
    disabledReason,
    queryClient,
    wagmiConfig,
    publicEnvironment,
    walletEnvironment,
    tools,
    retryEvent,
    retryFire,
  ]);
};
