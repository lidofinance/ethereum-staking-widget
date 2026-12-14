import { useFormState, useWatch, type FieldError } from 'react-hook-form';

import { amountCheckError } from 'shared/hook-form';

/** the message of a failed check of the entered amount */
export const useVaultAmountError = (fieldName = 'amount') => {
  const { errors } = useFormState({ name: fieldName });
  const amount = useWatch({ name: fieldName }) as bigint | null | undefined;
  const error = amountCheckError(
    errors[fieldName] as FieldError | undefined,
    amount,
  );
  return error?.message || undefined;
};
