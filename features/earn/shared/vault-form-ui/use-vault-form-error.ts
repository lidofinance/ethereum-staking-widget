import { useFormState, useWatch, type FieldError } from 'react-hook-form';

import {
  isValidationErrorTypeUnhandled,
  isValidationErrorTypeValidate,
} from 'shared/hook-form/validation/validation-error';

import type { VaultAmountErrorPayload } from './validation';

export type VaultAmountFieldError = {
  message: string;
  details?: string;
  isBalance: boolean;
};

export type VaultFormError = {
  // an error in the amount the user entered
  field?: VaultAmountFieldError;
  // the validation itself failed, e.g. the balances did not load in time
  isUnhandled: boolean;
};

type ErrorWithPayload = FieldError & {
  payload?: Partial<VaultAmountErrorPayload>;
};

export const useVaultFormError = (fieldName = 'amount'): VaultFormError => {
  const { errors } = useFormState();
  const amount = useWatch({ name: fieldName }) as bigint | null | undefined;

  const isUnhandled = Object.values(errors).some((error) =>
    isValidationErrorTypeUnhandled((error as FieldError | undefined)?.type),
  );

  const error = errors[fieldName] as ErrorWithPayload | undefined;
  const isEmpty = !amount;
  if (
    isEmpty ||
    !error?.message ||
    !isValidationErrorTypeValidate(error.type)
  ) {
    return { isUnhandled };
  }

  return {
    isUnhandled,
    field: {
      message: error.message,
      details: error.payload?.details,
      isBalance: error.payload?.reason === 'balance',
    },
  };
};
