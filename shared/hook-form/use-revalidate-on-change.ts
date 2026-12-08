import { useEffect, useRef } from 'react';

import { isFieldIn } from './field-path';

import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

type UseRevalidateOnChangeArgs<T extends FieldValues> = {
  form: Pick<UseFormReturn<T>, 'watch' | 'trigger' | 'getFieldState'>;
  sources: readonly Path<T>[];
  targets: readonly Path<T>[];
};

/**
 * Re-validates `targets` when a source changes, however it changed: RHF
 * leaves cross-field errors stale otherwise. Only targets the user has
 * seen (dirty, touched, or with an error).
 */
export const useRevalidateOnChange = <T extends FieldValues>({
  form: { watch, trigger, getFieldState },
  sources,
  targets,
}: UseRevalidateOnChangeArgs<T>) => {
  const fieldsRef = useRef({ sources, targets });
  fieldsRef.current = { sources, targets };

  useEffect(() => {
    const subscription = watch((_values, { name }) => {
      if (!name) return;
      const { sources, targets } = fieldsRef.current;
      if (!isFieldIn(name, sources)) return;

      const shown = targets.filter((target) => {
        const { isDirty, isTouched, error } = getFieldState(target);
        return isDirty || isTouched || !!error;
      });
      if (shown.length > 0) void trigger(shown);
    });
    return () => subscription.unsubscribe();
  }, [watch, trigger, getFieldState]);
};
