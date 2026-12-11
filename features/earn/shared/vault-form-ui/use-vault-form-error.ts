import { useFormState, useWatch, type FieldError } from 'react-hook-form';

import { isValidationErrorTypeValidate } from 'shared/validation';
import { isVaultBalanceMessage } from 'features/earn/shared/vault-form-resolver';

export type VaultAmountFieldError = {
  message: string;
  isBalance: boolean;
};

export type VaultFormError = {
  /** an error in the amount the user entered */
  field?: VaultAmountFieldError;
};

/** the amount's check error; none for an empty amount or a check that did not run */
export const useVaultFormError = (fieldName = 'amount'): VaultFormError => {
  const { errors } = useFormState();
  const amount = useWatch({ name: fieldName }) as bigint | null | undefined;

  const error = errors[fieldName] as FieldError | undefined;
  if (
    !amount ||
    !error?.message ||
    !isValidationErrorTypeValidate(error.type)
  ) {
    return {};
  }

  return {
    field: {
      message: error.message,
      isBalance: isVaultBalanceMessage(error.message),
    },
  };
};
