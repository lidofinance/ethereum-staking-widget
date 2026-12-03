import type { z } from 'zod';

import { ValidationError } from 'shared/hook-form/validation/validation-error';

/** blocks without a text: zod would swap an empty message for its default */
export const SILENT_ISSUE = { silent: true } as const;

const isSilent = (issue: z.core.$ZodIssue) =>
  issue.code === 'custom' &&
  (issue.params as { silent?: boolean } | undefined)?.silent === true;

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
    !issue || isSilent(issue) ? '' : issue.message,
  );
};
