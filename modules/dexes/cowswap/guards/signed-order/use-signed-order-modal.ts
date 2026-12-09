import { useCallback, useMemo, useRef, useState } from 'react';

import { trackMatomoEvent } from 'utils/track-matomo-event';

import type { CowswapAnalyticsEvents } from '../../profile';
import type { SignedOrderModalControls } from './verify-with-retry';

export type SignedOrderModalStage = 'mismatch' | 'unverified' | 'verifying';

export type SignedOrderModalState = {
  open: boolean;
  stage: SignedOrderModalStage;
  // changes on every stage shown: the consent checkbox starts unchecked each time
  showId: number;
};

const INITIAL_STATE: SignedOrderModalState = {
  open: false,
  stage: 'unverified',
  showId: 0,
};

export type SignedOrderModalEvents = Pick<
  CowswapAnalyticsEvents,
  | 'signedOrderMismatch'
  | 'signedOrderMismatchProceed'
  | 'signedOrderUnverified'
  | 'signedOrderUnverifiedRetry'
>;

export const useSignedOrderModal = (events: SignedOrderModalEvents) => {
  const [state, setState] = useState<SignedOrderModalState>(INITIAL_STATE);
  const resolveAnswerRef = useRef<((answer: boolean) => void) | null>(null);

  const answer = useCallback((value: boolean) => {
    resolveAnswerRef.current?.(value);
    resolveAnswerRef.current = null;
  }, []);

  const show = useCallback(
    (stage: SignedOrderModalStage) =>
      new Promise<boolean>((resolve) => {
        // a pending question is answered "no" when the next stage replaces it
        answer(false);
        resolveAnswerRef.current = resolve;
        setState((prev) => ({ open: true, stage, showId: prev.showId + 1 }));
        if (stage === 'mismatch') trackMatomoEvent(events.signedOrderMismatch);
        if (stage === 'unverified') {
          trackMatomoEvent(events.signedOrderUnverified);
        }
      }),
    [answer, events],
  );

  // closing in any way cancels the flow
  const close = useCallback(() => {
    answer(false);
    // keeps the stage: no content swap during the close animation
    setState((prev) => ({ ...prev, open: false }));
  }, [answer]);

  const retry = useCallback(() => {
    trackMatomoEvent(events.signedOrderUnverifiedRetry);
    answer(true);
  }, [answer, events]);

  const submitAnyway = useCallback(() => {
    trackMatomoEvent(events.signedOrderMismatchProceed);
    answer(true);
    setState((prev) => ({ ...prev, open: false }));
  }, [answer, events]);

  const controls = useMemo<SignedOrderModalControls>(
    () => ({
      askToRetry: () => show('unverified'),
      showVerifying: () => show('verifying'),
      askToSubmitAnyway: () => show('mismatch'),
      close,
    }),
    [show, close],
  );

  return { state, controls, close, retry, submitAnyway };
};
