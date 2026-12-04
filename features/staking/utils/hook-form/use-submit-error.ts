import {
  get,
  useFormState,
  type FieldError,
  type FieldValues,
  type Path,
} from 'react-hook-form';

import { isValidationErrorTypeValidate } from 'shared/hook-form/validation/validation-error';

import { REQUIRED_ERROR } from '../validation';

/** a validation that could not run (data did not load): submit stays enabled */
export const DATA_UNAVAILABLE_ERROR = 'DATA_UNAVAILABLE';

export type SubmitError = {
  message?: string;
  isBlocking: boolean;
};

/**
 * The first of `fields` with an error decides: a validation error blocks
 * submit, an unavailable-data one does not. Errors appear once a field is
 * changed or the form submitted, so an untouched form stays submittable.
 */
export const useSubmitError = <T extends FieldValues>(
  fields: readonly Path<T>[],
): SubmitError | null => {
  // `isValid` stays unread: reading it runs the resolver on mount
  const { errors } = useFormState<T>();
  for (const field of fields) {
    const error: FieldError | undefined = get(errors, field);
    if (!error) continue;
    if (
      isValidationErrorTypeValidate(error.type) ||
      error.type === REQUIRED_ERROR
    ) {
      return { message: error.message || undefined, isBlocking: true };
    }
    if (error.type === DATA_UNAVAILABLE_ERROR) {
      return { message: error.message || undefined, isBlocking: false };
    }
  }
  return null;
};
