import { ValidationError } from './validation-error';

import type { FieldError } from 'react-hook-form';
import type { z } from 'zod';

/** a missing value: its text labels the submit, the field stays unmarked */
export const REQUIRED_ISSUE = { required: true } as const;

/** the error type a `REQUIRED_ISSUE` is reported with */
export const REQUIRED_ERROR = 'REQUIRED';

/** more than the balance: the amount input shows its balance in red */
export const BALANCE_ISSUE = { balance: true } as const;

type IssueParams = { required?: boolean; balance?: boolean };

// only a custom issue carries params
const paramsOf = (issue: z.core.$ZodIssue | undefined) =>
  issue?.code === 'custom'
    ? (issue.params as IssueParams | undefined)
    : undefined;

/** a field error from a `BALANCE_ISSUE` */
export const isBalanceError = (
  error: (FieldError & { payload?: IssueParams }) | undefined,
) => error?.payload?.balance === true;

/**
 * The first issue becomes a ValidationError on its top-level field. The
 * params of a custom issue become the error's payload.
 */
export const parseOrThrow = <T>(
  schema: z.ZodType<T>,
  values: unknown,
  fallbackField = 'amount',
): T => {
  const result = schema.safeParse(values);
  if (result.success) return result.data;
  const [issue] = result.error.issues;
  const params = paramsOf(issue);
  throw new ValidationError(
    String(issue?.path[0] ?? fallbackField),
    issue?.message ?? '',
    params?.required ? REQUIRED_ERROR : undefined,
    params,
  );
};
