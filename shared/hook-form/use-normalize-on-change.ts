import { useEffect, useRef } from 'react';

import { isFieldIn } from './field-path';

import type {
  FieldValues,
  Path,
  PathValue,
  UseFormReturn,
} from 'react-hook-form';

type UseNormalizeOnChangeArgs<T extends FieldValues, N extends Path<T>> = {
  form: Pick<UseFormReturn<T>, 'watch' | 'getValues' | 'setValue'>;
  sources: readonly Path<T>[];
  field: N;
  /**
   * returns the same object when fine; keep it memoized, a new one re-applies
   */
  normalize: (values: T) => PathValue<T, N>;
};

/**
 * keeps a field consistent with others; sets it only when the fixed value
 * differs
 */
export const useNormalizeOnChange = <T extends FieldValues, N extends Path<T>>({
  form: { watch, getValues, setValue },
  sources,
  field,
  normalize,
}: UseNormalizeOnChangeArgs<T, N>) => {
  const argsRef = useRef({ sources, field, normalize });
  argsRef.current = { sources, field, normalize };

  useEffect(() => {
    const apply = () => {
      const { field, normalize } = argsRef.current;
      const current = getValues(field);
      const next = normalize(getValues());
      if (next !== current) setValue(field, next, { shouldValidate: true });
    };
    apply();
    const subscription = watch((_values, { name }) => {
      if (!name) return;
      if (isFieldIn(name, argsRef.current.sources)) apply();
    });
    return () => subscription.unsubscribe();
  }, [watch, getValues, setValue, normalize]);
};
