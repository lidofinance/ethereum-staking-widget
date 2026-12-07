import type { z } from 'zod';

import { ValidationError } from 'shared/hook-form/validation/validation-error';

/** a missing value: its text labels the submit, the field stays unmarked */
export const REQUIRED_ISSUE = { required: true } as const;

/** the error type a `REQUIRED_ISSUE` is reported with */
export const REQUIRED_ERROR = 'REQUIRED';

const isRequired = (issue: z.core.$ZodIssue) =>
  issue.code === 'custom' &&
  (issue.params as { required?: boolean } | undefined)?.required === true;

/** the first issue becomes a ValidationError on its top-level field */
export const parseOrThrow = <T>(
  schema: z.ZodType<T>,
  values: unknown,
  fallbackField = 'amount',
): T => {
  const result = schema.safeParse(values);
  if (result.success) return result.data;
  const [issue] = result.error.issues;
  throw new ValidationError(
    String(issue?.path[0] ?? fallbackField),
    issue?.message ?? '',
    issue && isRequired(issue) ? REQUIRED_ERROR : undefined,
  );
};
