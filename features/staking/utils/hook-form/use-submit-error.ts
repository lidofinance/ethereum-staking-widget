import {
  get,
  useFormState,
  type FieldError,
  type FieldValues,
  type Path,
} from 'react-hook-form';

import { isValidationErrorTypeValidate } from 'shared/hook-form/validation/validation-error';

/** a validation that could not run (data did not load): submit stays enabled */
export const DATA_UNAVAILABLE_ERROR = 'DATA_UNAVAILABLE';

export type SubmitError = {
  message?: string;
  isBlocking: boolean;
};

/**
 * The first of `fields` with an error decides: a validation error blocks
 * submit, an unavailable-data one does not. An untouched field has no
 * error yet, so `isValid` (resolver in the background) blocks too.
 */
export const useSubmitError = <T extends FieldValues>(
  fields: readonly Path<T>[],
): SubmitError | null => {
  const { errors, isValid } = useFormState<T>();
  for (const field of fields) {
    const error: FieldError | undefined = get(errors, field);
    if (!error) continue;
    if (isValidationErrorTypeValidate(error.type)) {
      return { message: error.message || undefined, isBlocking: true };
    }
    if (error.type === DATA_UNAVAILABLE_ERROR) {
      return { message: error.message || undefined, isBlocking: false };
    }
  }
  return isValid ? null : { isBlocking: true };
};
