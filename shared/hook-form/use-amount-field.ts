import { useState, type ChangeEvent } from 'react';
import { formatUnits, parseUnits } from 'viem';
import {
  useController,
  type Control,
  type FieldError,
  type FieldPathByValue,
  type FieldValues,
} from 'react-hook-form';

import {
  isBalanceError,
  isValidationErrorTypeValidate,
} from 'shared/validation';

const parseAmount = (text: string, decimals: number) => {
  if (!text) return null;
  try {
    return parseUnits(text, decimals);
  } catch {
    return null;
  }
};

const formatAmount = (amount: bigint | null, decimals: number) =>
  amount === null ? '' : formatUnits(amount, decimals);

/**
 * The error of a check of an entered amount. A missing amount, wallet or
 * data does not mark the field.
 */
export const amountCheckError = (
  error: FieldError | undefined,
  amount: bigint | null | undefined,
) => (amount && isValidationErrorTypeValidate(error?.type) ? error : undefined);

type UseAmountFieldArgs<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPathByValue<T, bigint | null>;
  decimals?: number;
};

/**
 * A text input bound to a `bigint | null` field: typed text survives as is
 * ("1.", "0.10"); an outside change (reset, Max, query param) replaces it.
 */
export const useAmountField = <T extends FieldValues>({
  control,
  name,
  decimals = 18,
}: UseAmountFieldArgs<T>) => {
  const { field, fieldState } = useController({ control, name });
  const amount = field.value as bigint | null;
  const fieldError = amountCheckError(fieldState.error, amount);

  const [text, setText] = useState(() => formatAmount(amount, decimals));
  if (parseAmount(text, decimals) !== amount) {
    setText(formatAmount(amount, decimals));
  }

  return {
    inputProps: {
      ref: field.ref,
      name: field.name,
      onBlur: field.onBlur,
      value: text,
      decimals,
      inputMode: 'decimal' as const,
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        setText(event.target.value);
        field.onChange(parseAmount(event.target.value, decimals));
      },
    },
    error: fieldError?.message || undefined,
    isBalanceError: isBalanceError(fieldError),
    setAmount: field.onChange as (amount: bigint) => void,
  };
};
