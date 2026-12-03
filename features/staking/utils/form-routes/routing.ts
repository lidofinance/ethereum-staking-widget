import { useMemo } from 'react';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import invariant from 'tiny-invariant';
import { useConfig } from 'wagmi';

import { useFormControllerRetry } from 'shared/hook-form/form-controller';
import type { EventSubscription } from 'utils/event-subscription';
import { weiToEth } from 'utils/weiToEth';
import type { StakeFeaturePart } from 'config/external-config';

import { rateQueryOptions } from '../chain-reads';
import { useStakeFeatureState } from '../feature-switch';

import {
  createRouteRequester,
  routeContextQueryOptions,
  type RouteRequester,
} from './context';
import { runGuardedSubmit } from './guarded-submit';
import type {
  FormRoute,
  FormRouteSpec,
  RoutePublicEnvironment,
  RouteQuoteDeps,
  RouteSubmitResult,
} from './types';

/**
 * one constant per form; its hooks run in useFormRouting, keep their results
 * memoized
 */
export type FormRoutingConfig<S extends FormRouteSpec, TEnvironment> = {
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
  /** hook; null without an account */
  useEnvironment: () => TEnvironment | null;
  /** hook; null without an account */
  useSubmitTools: () => S['tools'] | null;
  toDeps: (
    pair: S['pair'],
    environment: RoutePublicEnvironment & TEnvironment,
  ) => S['deps'];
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
  pairFields: readonly (keyof S['pair'] & string)[];
  resolve: (pair: S['pair']) => FormRoute<S> | null;
  chainOf: (pair: S['pair']) => number;
  tokenOf: (pair: S['pair']) => string;
  toPair: (values: Pick<S['values'], keyof S['pair']>) => S['pair'];
  /** null without an account */
  getDeps: (pair: S['pair']) => S['deps'] | null;
  /** null without an account */
  contextQueryOptions: (
    route: FormRoute<S>,
    pair: S['pair'],
  ) => ReturnType<typeof routeContextQueryOptions> | null;
  rateQueryOptions: (
    route: FormRoute<S>,
    pair: S['pair'],
  ) => ReturnType<typeof rateQueryOptions>;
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

export const useFormRouting = <S extends FormRouteSpec, TEnvironment>(
  config: FormRoutingConfig<S, TEnvironment>,
): FormRouting<S> => {
  const queryClient = useQueryClient();
  const wagmiConfig = useConfig();
  const environment = config.useEnvironment();
  const tools = config.useSubmitTools();
  const { retryEvent, retryFire } = useFormControllerRetry();
  const { disabledReason } = useStakeFeatureState(config.feature);

  return useMemo(() => {
    const { name, pairFields } = config;
    const publicEnvironment = { queryClient, wagmiConfig };
    const toPair = (values: Pick<S['values'], keyof S['pair']>) =>
      Object.fromEntries(
        pairFields.map((field) => [field, values[field]]),
      ) as S['pair'];
    const getDeps = (pair: S['pair']) =>
      environment
        ? config.toDeps(pair, { ...publicEnvironment, ...environment })
        : null;
    const getQuoteDeps = (pair: S['pair']): RouteQuoteDeps<S> => ({
      ...pair,
      ...publicEnvironment,
    });

    const requester = createRouteRequester<S>({
      form: name,
      queryClient,
      getDeps: (pair) => {
        const deps = getDeps(pair);
        invariant(deps, 'a route context needs its environment');
        return deps;
      },
      getQuoteDeps,
    });

    const submit = async (
      values: S['values'],
    ): Promise<RouteSubmitResult<S>> => {
      const pair = toPair(values);
      const route = config.resolve(pair);
      invariant(route, 'validated values must have a route');
      invariant(tools, 'submit needs its tools');
      invariant(!disabledReason, `${name} is switched off`);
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
      getDeps,
      contextQueryOptions: (route, pair) => {
        const deps = disabledReason ? null : getDeps(pair);
        return deps ? routeContextQueryOptions(name, route, deps) : null;
      },
      rateQueryOptions: (route, pair) => ({
        ...rateQueryOptions(route.rateQuery(getQuoteDeps(pair))),
        enabled: !disabledReason,
      }),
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
    environment,
    tools,
    retryEvent,
    retryFire,
  ]);
};
