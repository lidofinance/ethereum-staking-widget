import type {
  FieldErrors,
  FieldValues,
  Path,
  Resolver,
  ResolverResult,
} from 'react-hook-form';
import invariant from 'tiny-invariant';
import type { z } from 'zod';

import {
  handleResolverValidationError,
  type ResolverErrorResult,
} from 'shared/hook-form/validation/validation-error';

import { parseOrThrow } from '../validation';

export type BuildFormValidationResolverArgs<
  TInput extends FieldValues,
  TContext,
  TOutput extends FieldValues,
> = {
  /** for logs and the unknown-error toast */
  formName: string;
  /**
   * a registered field for errors of no field (wallet, network); shown on
   * submit only
   */
  fallbackField: Path<TInput>;
  /**
   * fixes what the UI has not caught up with yet; submit gets the fixed values
   */
  normalize?: (values: TInput, context: TContext) => TInput;
  schema: z.ZodType<TOutput, TInput>;
  /**
   * checks needing more than the values; a thrown ValidationError is reported
   */
  afterSchema?: (
    validated: TOutput,
    context: TContext,
  ) => Promise<ResolverErrorResult | void>;
};

// the shared results are keyed by field name; RHF types them per form
const asFormError = <TInput extends FieldValues, TOutput>({
  errors,
}: ResolverErrorResult): ResolverResult<TInput, TOutput> => ({
  values: {},
  errors: errors as FieldErrors<TInput>,
});

/**
 * normalize, then the zod schema, then `afterSchema`; the first issue
 * becomes the error. Wrap with useLatestResolver.
 */
export const buildFormValidationResolver = <
  TInput extends FieldValues,
  TContext,
  TOutput extends FieldValues,
>({
  formName,
  fallbackField,
  normalize,
  schema,
  afterSchema,
}: BuildFormValidationResolverArgs<TInput, TContext, TOutput>): Resolver<
  TInput,
  TContext,
  TOutput
> => {
  return async (values, context): Promise<ResolverResult<TInput, TOutput>> => {
    const fail = (result: ResolverErrorResult) =>
      asFormError<TInput, TOutput>(result);
    try {
      invariant(context, `[${formName}] validation context is required`);

      const fixed = normalize ? normalize(values, context) : values;
      const validated = parseOrThrow(schema, fixed, fallbackField);

      const failure = await afterSchema?.(validated, context);
      if (failure) return fail(failure);

      return { values: validated, errors: {} };
    } catch (error) {
      return fail(
        handleResolverValidationError(error, formName, fallbackField),
      );
    }
  };
};
