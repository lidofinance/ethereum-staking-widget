import { useCallback, useEffect, useRef } from 'react';

import { useFormControllerRetry } from 'shared/hook-form/form-controller';
import { useTransactionStageModal } from 'shared/transaction-stage-modal';

import type { EventSubscription } from 'utils/event-subscription';

type UseSameAttemptRetryArgs = {
  /** fired by Try again of the modal */
  retryEvent: EventSubscription;
  /** what a submit would send now: the account and the pair */
  getAttemptKey: () => string;
};

/**
 * Try again repeats the failed submit only while the account and the pair
 * are the ones it had. Otherwise it closes the modal, so the user sees the
 * changed form first.
 */
export const useSameAttemptRetry = ({
  retryEvent: modalRetryEvent,
  getAttemptKey,
}: UseSameAttemptRetryArgs) => {
  const { dispatchTransactionModal } = useTransactionStageModal();
  const { retryEvent, retryFire } = useFormControllerRetry();
  const submittedKeyRef = useRef<string>(undefined);

  const rememberAttempt = useCallback(() => {
    submittedKeyRef.current = getAttemptKey();
  }, [getAttemptKey]);

  useEffect(
    () =>
      modalRetryEvent.subscribe(() => {
        if (submittedKeyRef.current === getAttemptKey()) return retryFire();
        dispatchTransactionModal({ type: 'close' });
        return false;
      }),
    [modalRetryEvent, getAttemptKey, retryFire, dispatchTransactionModal],
  );

  return { retryEvent, rememberAttempt };
};
