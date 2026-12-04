import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type PropsWithChildren,
} from 'react';
import {
  FormProvider,
  useForm,
  useFormContext,
  useWatch,
  type DefaultValues,
  type FieldValues,
  type Resolver,
  type UseFormReturn,
} from 'react-hook-form';
import invariant from 'tiny-invariant';

import { useDappStatus } from 'modules/web3';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import {
  FormControllerProvider,
  type FormControllerContextValueType,
} from 'shared/hook-form/form-controller';

import { useLatestResolver, useRevalidateOnChange } from '../hook-form';

import type { RoutedValidationContext } from './routed-form-resolver';
import type { FormRouting, FormRoutingConfig } from './routing';
import type { FormRouteSpec } from './types';
import { useFormRouteState, type FormRouteState } from './use-form-route-state';
import { useRoutedFormController } from './use-routed-form-controller';

type RoutedFormValues = FieldValues & { amount: bigint | null };

type RoutedFormStatus = {
  /** why the picked route cannot run, whatever the wallet; none while it can */
  disabledReason?: string;
  /** what the public status blocks, before connecting */
  publicNotice?: string;
  hasWallet: boolean;
};

const RoutedFormStatusContext = createContext<RoutedFormStatus>({
  hasWallet: false,
});
RoutedFormStatusContext.displayName = 'RoutedFormStatus';

/** the open routed form's status, for its shared parts (the submit) */
export const useRoutedFormStatus = () => useContext(RoutedFormStatusContext);

type UseRoutedFormArgs<
  S extends FormRouteSpec,
  TInput extends RoutedFormValues,
  TExtra extends object,
  TOutput extends FieldValues,
> = {
  routing: FormRouting<S>;
  defaultValues: DefaultValues<TInput>;
  /** extra resolver context; keep it memoized */
  context?: NoInfer<TExtra>;
  resolver: Resolver<TInput, RoutedValidationContext<S, TExtra>, TOutput>;
};

/**
 * Shared harness of every routed form: the form (latest resolver result
 * wins), amount re-validated on pair change, route state, and the
 * controller (submit runs the route; success clears the amount only).
 */
export const useRoutedForm = <
  S extends FormRouteSpec,
  TInput extends RoutedFormValues,
  TOutput extends FieldValues & S['values'],
  TExtra extends object = object,
>({
  routing,
  defaultValues,
  context,
  resolver,
}: UseRoutedFormArgs<S, TInput, TExtra, TOutput>) => {
  // stable combine context + routing
  const validationContext = useMemo(
    () => ({ ...(context as TExtra), routing }),
    [context, routing],
  );

  // core hook form setup
  const form = useForm<TInput, RoutedValidationContext<S, TExtra>, TOutput>({
    defaultValues,
    context: validationContext,
    resolver: useLatestResolver(resolver),
    mode: 'onChange',
  });

  // every routed form has an amount and its pair's fields: typed as such for
  // the shared hooks
  const routedForm = form as unknown as UseFormReturn<RoutedFormValues>;
  const { control, getValues, trigger } = routedForm;

  // the route's checks sit on the amount but depend on the pair
  useRevalidateOnChange({
    form: routedForm,
    sources: routing.pairFields,
    targets: ['amount'],
  });

  // revalidate on route/account change
  const { address } = useDappStatus();
  const revalidate = useCallback(() => {
    if (getValues('amount') !== null) void trigger();
  }, [getValues, trigger]);
  useEffect(revalidate, [address, revalidate]);

  const amount = useWatch({ control, name: 'amount' });
  const pairValues = useWatch({ control, name: routing.pairFields });
  // stable key for stable pair object
  const pairKey = JSON.stringify(pairValues);
  const pair = useMemo(
    () =>
      Object.fromEntries(
        routing.pairFields.map((field, index) => [field, pairValues[index]]),
      ) as S['pair'],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by JSON
    [routing, pairKey],
  );

  // pick current route
  const routeState = useFormRouteState({
    routing,
    pair,
    amount,
    onContextChange: revalidate,
  });

  // a state the route's info reports, tracked each time it begins (or the
  // pair changes while it holds)
  const { route, info } = routeState;
  const infoEvent =
    route && info !== undefined ? route.analytics.fromInfo?.(info) : undefined;
  const trackedChainId = routing.chainOf(pair);
  const trackedToken = routing.tokenOf(pair);
  useEffect(() => {
    if (!infoEvent) return;
    trackMatomoEvent(infoEvent, {
      chainId: trackedChainId,
      token: trackedToken,
    });
  }, [infoEvent, trackedChainId, trackedToken]);

  const controller = useRoutedFormController<S, TInput, TOutput>({
    routing,
    form,
    onReset: useCallback(
      (values: TInput) => form.reset({ ...values, amount: null }),
      [form],
    ),
  });

  return { form, routeState, controller };
};

type RoutedFormProviderProps<
  S extends FormRouteSpec,
  TInput extends FieldValues,
  TContext,
  TOutput extends FieldValues,
> = PropsWithChildren<{
  form: UseFormReturn<TInput, TContext, TOutput>;
  routeState: FormRouteState<S>;
  controller: FormControllerContextValueType<TInput, TOutput>;
}>;

/** a routed form's providers and typed hooks, named after its routing */
export const createRoutedFormContext = <
  S extends FormRouteSpec,
  TInput extends FieldValues,
  TContext,
  TOutput extends FieldValues,
>({
  name,
}: Pick<FormRoutingConfig<S, unknown>, 'name'>) => {
  const RouteStateContext = createContext<FormRouteState<S> | null>(null);
  RouteStateContext.displayName = `${name}RouteState`;

  const useRouteState = () => {
    const value = useContext(RouteStateContext);
    invariant(value, `${name} route state was used outside its form`);
    return value;
  };

  const useRoutedFormContext = () =>
    useFormContext<TInput, TContext, TOutput>();

  const RoutedFormProvider = ({
    form,
    routeState,
    controller,
    children,
  }: RoutedFormProviderProps<S, TInput, TContext, TOutput>) => {
    const { blockedReason: disabledReason, publicNotice } = routeState;
    const { hasWallet } = routeState.routing;
    const status = useMemo(
      () => ({ disabledReason, publicNotice, hasWallet }),
      [disabledReason, publicNotice, hasWallet],
    );
    return (
      <FormProvider {...form}>
        <RouteStateContext.Provider value={routeState}>
          <RoutedFormStatusContext.Provider value={status}>
            <FormControllerProvider value={controller}>
              {children}
            </FormControllerProvider>
          </RoutedFormStatusContext.Provider>
        </RouteStateContext.Provider>
      </FormProvider>
    );
  };

  return { RoutedFormProvider, useRouteState, useRoutedFormContext };
};
