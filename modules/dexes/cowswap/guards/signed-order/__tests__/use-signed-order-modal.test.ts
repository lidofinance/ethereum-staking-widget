import { describe, it, expect, vi, beforeEach } from 'vitest';

import { renderHook } from 'features/stake/shared/__tests__/stake-test-utils';

import { trackMatomoEvent } from 'utils/track-matomo-event';

import { useSignedOrderModal } from '../use-signed-order-modal';
import type { SignedOrderModalState } from '../use-signed-order-modal';

// the static renderer does not re-render: the latest state is kept here
const modalState = vi.hoisted(() => ({
  current: undefined as SignedOrderModalState | undefined,
}));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useState: <T>(initial: T) => {
      modalState.current ??= initial as SignedOrderModalState;
      return [
        initial,
        (next: T | ((prev: T) => T)) => {
          modalState.current = (
            typeof next === 'function'
              ? (next as (prev: T) => T)(modalState.current as T)
              : next
          ) as SignedOrderModalState;
        },
      ];
    },
  };
});

vi.mock('utils/track-matomo-event', () => ({ trackMatomoEvent: vi.fn() }));

const EVENTS = {
  signedOrderMismatch: 'mismatch',
  signedOrderMismatchProceed: 'mismatchProceed',
  signedOrderUnverified: 'unverified',
  signedOrderUnverifiedRetry: 'unverifiedRetry',
} as never;

const render = () => renderHook(() => useSignedOrderModal(EVENTS));

beforeEach(() => {
  modalState.current = undefined;
  vi.mocked(trackMatomoEvent).mockClear();
});

describe('useSignedOrderModal', () => {
  it('shows the asked stage', () => {
    const modal = render();

    void modal.controls.askToSubmitAnyway();

    expect(modalState.current).toMatchObject({ open: true, stage: 'mismatch' });
  });

  it('closing answers "no" and hides the modal', async () => {
    const modal = render();
    const answer = modal.controls.askToSubmitAnyway();

    modal.close();

    await expect(answer).resolves.toBe(false);
    expect(modalState.current?.open).toBe(false);
  });

  it('"Continue anyway" answers "yes" and hides the modal', async () => {
    const modal = render();
    const answer = modal.controls.askToSubmitAnyway();

    modal.submitAnyway();

    await expect(answer).resolves.toBe(true);
    expect(modalState.current?.open).toBe(false);
  });

  it('"Try again" answers "yes" and keeps the modal for the check', async () => {
    const modal = render();
    const answer = modal.controls.askToRetry();

    modal.retry();

    await expect(answer).resolves.toBe(true);
    expect(modalState.current).toMatchObject({
      open: true,
      stage: 'unverified',
    });
  });

  it('the next stage answers "no" to the one it replaces', async () => {
    const modal = render();
    const verifying = modal.controls.showVerifying();

    void modal.controls.askToSubmitAnyway();

    await expect(verifying).resolves.toBe(false);
    expect(modalState.current?.stage).toBe('mismatch');
  });

  it('every stage shown gets a new id, so the consent starts unchecked', () => {
    const modal = render();

    void modal.controls.askToSubmitAnyway();
    const firstId = modalState.current?.showId;
    modal.close();
    void modal.controls.askToSubmitAnyway();

    expect(modalState.current?.showId).not.toBe(firstId);
  });
});

describe('useSignedOrderModal: analytics', () => {
  it('reports a shown mismatch and the user proceeding', () => {
    const modal = render();

    void modal.controls.askToSubmitAnyway();
    modal.submitAnyway();

    expect(vi.mocked(trackMatomoEvent).mock.calls).toEqual([
      ['mismatch'],
      ['mismatchProceed'],
    ]);
  });

  it('reports a failed check and the retry', () => {
    const modal = render();

    void modal.controls.askToRetry();
    modal.retry();

    expect(vi.mocked(trackMatomoEvent).mock.calls).toEqual([
      ['unverified'],
      ['unverifiedRetry'],
    ]);
  });

  it('reports nothing for a closed modal or the running check', () => {
    const modal = render();

    void modal.controls.showVerifying();
    modal.close();

    expect(trackMatomoEvent).not.toHaveBeenCalled();
  });
});
