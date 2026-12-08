import { useMemo } from 'react';

import { useAwaiter } from 'shared/hooks/use-awaiter';

/**
 * The async validation context of a vault form.
 * Do not use `useAwaiter(value).awaiter` for it:
 * - VaultAmountInput checks the amount again when the balance changes.
 * - Child effects run before parent effects. This check starts before the
 *   useAwaiter effect replaces the promise, so it reads the old balance.
 * - Example: the balance goes up to 20 ETH, but "Insufficient ETH balance" stays.
 * A known value gives a resolved promise in the same render.
 * A missing value gives the useAwaiter promise. It resolves when the value comes.
 */
export const useCurrentValueAwaiter = <T>(value: T | undefined): Promise<T> => {
  const { awaiter: pending } = useAwaiter(value);
  return useMemo(
    () => (value ? Promise.resolve(value) : pending),
    [value, pending],
  );
};
