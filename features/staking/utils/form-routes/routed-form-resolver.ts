import type { FieldValues } from 'react-hook-form';
import invariant from 'tiny-invariant';
import { toast } from '@lidofinance/lido-app-ui';

import {
  walletNotConnectedResult,
  type ResolverErrorResult,
} from 'shared/hook-form/validation/validation-error';

import { errorTexts } from '../error-texts';
import {
  DATA_UNAVAILABLE_ERROR,
  buildFormValidationResolver,
  type BuildFormValidationResolverArgs,
} from '../hook-form';
import { parseOrThrow } from '../validation';

import type { FormRouting, FormRoutingConfig } from './routing';
import type { FormRouteSpec } from './types';

export type RoutedValidationContext<
  S extends FormRouteSpec,
  TExtra extends object = object,
> = TExtra & { routing: FormRouting<S> };

/**
 * The route context could not be read: one toast per form. The error sits
 * on the hidden fallback field, so it blocks this submit but not the
 * button: submitting again reads again.
 */
const dataUnavailableResult = (
  formName: string,
  field: string,
): ResolverErrorResult => {
  const message = errorTexts.general.form.networkDataUnavailable();
  toast(
    { title: message, status: 'error' },
    { id: `${formName}-network-data`, assertive: true },
  );
  return {
    values: {},
    errors: { [field]: { type: DATA_UNAVAILABLE_ERROR, message } },
  };
};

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
