import { useCallback, useMemo } from 'react';
import type {
  FieldValues,
  Path,
  PathValue,
  UseFormGetValues,
  UseFormSetValue,
} from 'react-hook-form';

import { useDappStatus } from 'modules/web3';

import { useSameAttemptRetry } from './use-same-attempt-retry';

import type { FormControllerContextValueType } from 'shared/hook-form/form-controller';
import type { ResetMode } from 'shared/hooks/use-wagmi-connection-changed-callback';

import type { FormRouting } from './routing';
import type { FormRouteSpec } from './types';

type UseRoutedFormControllerArgs<
  S extends FormRouteSpec,
  TInput extends FieldValues,
> = {
  routing: FormRouting<S>;
  form: {
    getValues: UseFormGetValues<TInput>;
    setValue: UseFormSetValue<TInput>;
  };
  onReset: (values: TInput) => void;
  resetFormOn?: ResetMode;
};

export const useRoutedFormController = <
  S extends FormRouteSpec,
  TInput extends FieldValues,
  TOutput extends FieldValues & S['values'],
>({
  routing,
  form: { getValues, setValue },
  onReset,
  resetFormOn = 'off',
}: UseRoutedFormControllerArgs<S, TInput>) => {
  const { address } = useDappStatus();
  const pairFields: readonly string[] = routing.pairFields;
  const getAttemptKey = useCallback(
    () =>
      JSON.stringify([
        address,
        pairFields.map((name) => getValues(name as Path<TInput>)),
      ]),
    [address, pairFields, getValues],
  );
  const { retryEvent, rememberAttempt } = useSameAttemptRetry({
    retryEvent: routing.retryEvent,
    getAttemptKey,
  });

  return useMemo(
    (): FormControllerContextValueType<TInput, TOutput> => ({
      onSubmit: async (values) => {
        rememberAttempt();
        const { isSuccess, nextValues = {} } = await routing.submit(values);
        for (const [name, value] of Object.entries(nextValues)) {
          setValue(
            name as Path<TInput>,
            value as PathValue<TInput, Path<TInput>>,
            { shouldValidate: true },
          );
        }
        return isSuccess;
      },
      onReset,
      retryEvent,
      resetFormOn,
    }),
    [routing, setValue, onReset, resetFormOn, retryEvent, rememberAttempt],
  );
};
