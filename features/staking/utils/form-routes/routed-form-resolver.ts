import invariant from 'tiny-invariant';

import { walletNotConnectedResult, parseOrThrow } from 'shared/validation';
import {
  buildFormValidationResolver,
  dataUnavailableResult,
  type BuildFormValidationResolverArgs,
} from 'shared/hook-form';

import type { FieldValues } from 'react-hook-form';
import type { FormRouting, FormRoutingConfig } from './routing';
import type { FormRouteSpec } from './types';

export type RoutedValidationContext<
  S extends FormRouteSpec,
  TExtra extends object = object,
> = TExtra & { routing: FormRouting<S> };

/** the form's schema, then the picked route's context read and schema */
export const buildRoutedFormResolver = <
  TInput extends FieldValues,
  TOutput extends FieldValues & S['values'],
  S extends FormRouteSpec,
  TExtra extends object = object,
>({
  routing: { name: formName },
  ...args
}: Omit<
  BuildFormValidationResolverArgs<
    TInput,
    RoutedValidationContext<S, TExtra>,
    TOutput
  >,
  'formName' | 'afterSchema'
> & {
  routing: Pick<FormRoutingConfig<S, unknown>, 'name'>;
}) => {
  const { fallbackField } = args;
  return buildFormValidationResolver<
    TInput,
    RoutedValidationContext<S, TExtra>,
    TOutput
  >({
    ...args,
    formName,
    afterSchema: async (validated, { routing }) => {
      const pair = routing.toPair(validated);
      // none is a bug: forms keep their pair routable
      const route = routing.resolve(pair);
      invariant(route, `[${formName}] the values must have a route`);

      // blocked: no reads; the submit shows why and stays blocked
      if (routing.blockedReasonOf(route, pair)) return;

      if (!routing.getWalletDeps(pair))
        return walletNotConnectedResult(fallbackField);

      let routeContext: unknown;
      try {
        routeContext = await routing.requester.request(route, pair);
      } catch (error) {
        console.warn(`[${formName}] route context read failed`, error);
        return dataUnavailableResult(formName, fallbackField);
      }

      parseOrThrow(route.getSchema(routeContext, pair), validated);
    },
  });
};
