import {
  FC,
  useCallback,
  useEffect,
  useRef,
  type BaseSyntheticEvent,
} from 'react';
import { useFormContext } from 'react-hook-form';

import { useWagmiConnectionChangedCallback } from 'shared/hooks/use-wagmi-connection-changed-callback';

import { useFormStatus } from '../form-status';
import { useFormControllerContext } from './form-controller-context';

export const FormController: FC<React.ComponentProps<'form'>> = ({
  children,
  ...props
}) => {
  const {
    handleSubmit,
    reset,
    getValues,
    formState: { disabled },
  } = useFormContext();
  const {
    onSubmit,
    onReset,
    retryEvent,
    resetFormOn = 'all',
  } = useFormControllerContext();
  const { disabledReason } = useFormStatus();
  const isBlocked = disabled || !!disabledReason;
  // The form can become blocked while validation runs.
  const submissionState = useRef({ mounted: true, isBlocked });
  submissionState.current.isBlocked = isBlocked;

  useEffect(() => {
    const state = submissionState.current;
    state.mounted = true;
    return () => {
      state.mounted = false;
    };
  }, []);

  const resetForm = useCallback(() => {
    // Read current values: the form may change while a transaction is pending.
    if (onReset) onReset(getValues());
    else reset();
  }, [onReset, getValues, reset]);

  const submit = useCallback(
    async (event?: BaseSyntheticEvent): Promise<boolean> => {
      if (
        !submissionState.current.mounted ||
        submissionState.current.isBlocked
      ) {
        event?.preventDefault?.();
        return false;
      }

      return (
        (await handleSubmit(async (values) => {
          if (
            !submissionState.current.mounted ||
            submissionState.current.isBlocked
          )
            return false;
          const success = await onSubmit(values);
          if (success) resetForm();
          return success;
        })(event)) ?? false
      );
    },
    [handleSubmit, onSubmit, resetForm],
  );

  useEffect(() => retryEvent.subscribe(submit), [retryEvent, submit]);
  useWagmiConnectionChangedCallback(resetForm, resetFormOn);

  return (
    <form autoComplete="off" onSubmit={submit} {...props}>
      {children}
    </form>
  );
};
