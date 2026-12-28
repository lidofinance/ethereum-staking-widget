import { useEffect } from 'react';

import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

type AmountForm<T extends FieldValues> = Pick<
  UseFormReturn<T>,
  'getValues' | 'trigger' | 'formState'
>;

/**
 * Checks the amount again when the data its checks read changes, e.g. a new
 * balance. A stale error would keep the submit blocked.
 */
export const useRevalidateAmount = <
  T extends FieldValues & { amount: bigint | null },
>(
  form: AmountForm<T>,
  dataKey: string,
) => {
  const { getValues, trigger, formState } = form;
  useEffect(() => {
    const field = 'amount' as Path<T>;
    if (getValues(field) !== null && !formState.isSubmitting)
      void trigger(field);
    // only new data starts a check, not the submit state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey, getValues, trigger]);
};
