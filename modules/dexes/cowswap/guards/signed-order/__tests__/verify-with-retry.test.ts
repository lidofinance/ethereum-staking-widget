import { describe, it, expect, vi } from 'vitest';

import { verifyWithRetry } from '../verify-with-retry';

import type { SignedTypedDataCheck } from '../../tx';
import type { SignedOrderModalControls } from '../verify-with-retry';

const never = () => new Promise<boolean>(() => undefined);

const makeModal = (
  overrides: Partial<SignedOrderModalControls> = {},
): SignedOrderModalControls => ({
  askToRetry: vi.fn(async () => true),
  showVerifying: vi.fn(never),
  askToSubmitAnyway: vi.fn(async () => true),
  close: vi.fn(),
  ...overrides,
});

const checks = (...results: SignedTypedDataCheck[]) => {
  const verify = vi.fn<() => Promise<SignedTypedDataCheck>>();
  results.forEach((result) => verify.mockResolvedValueOnce(result));
  return verify;
};

const isSessionActive = () => true;

describe('verifyWithRetry', () => {
  it.each(['valid', 'invalid'] as const)(
    'closes the modal on a %s signature',
    async (result) => {
      const modal = makeModal();

      await expect(
        verifyWithRetry({ verify: checks(result), modal, isSessionActive }),
      ).resolves.toBe(result);
      expect(modal.close).toHaveBeenCalledOnce();
      expect(modal.askToRetry).not.toHaveBeenCalled();
    },
  );

  it('leaves the modal open on a mismatch for the caller to ask', async () => {
    const modal = makeModal();

    await expect(
      verifyWithRetry({ verify: checks('mismatch'), modal, isSessionActive }),
    ).resolves.toBe('mismatch');
    expect(modal.close).not.toHaveBeenCalled();
  });

  it('checks again after "Try again" and closes once the signature is valid', async () => {
    const modal = makeModal();
    const verify = checks('unverified', 'valid');

    await expect(
      verifyWithRetry({ verify, modal, isSessionActive }),
    ).resolves.toBe('valid');
    expect(verify).toHaveBeenCalledTimes(2);
    expect(modal.showVerifying).toHaveBeenCalledOnce();
    expect(modal.close).toHaveBeenCalledOnce();
  });

  it('a retry that finds a mismatch leaves the modal open', async () => {
    const modal = makeModal();

    await expect(
      verifyWithRetry({
        verify: checks('unverified', 'mismatch'),
        modal,
        isSessionActive,
      }),
    ).resolves.toBe('mismatch');
    expect(modal.close).not.toHaveBeenCalled();
  });

  it('asks again after each failed check until the user closes the modal', async () => {
    const askToRetry = vi
      .fn<() => Promise<boolean>>()
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);
    const modal = makeModal({ askToRetry });
    const verify = checks('unverified', 'unverified', 'unverified');

    await expect(
      verifyWithRetry({ verify, modal, isSessionActive }),
    ).resolves.toBe('cancelled');
    expect(askToRetry).toHaveBeenCalledTimes(3);
    expect(verify).toHaveBeenCalledTimes(3);
  });

  it('closing the modal during a check cancels without waiting for the RPC', async () => {
    const modal = makeModal({ showVerifying: vi.fn(async () => false) });
    const verify = vi
      .fn<() => Promise<SignedTypedDataCheck>>()
      .mockResolvedValueOnce('unverified')
      .mockImplementationOnce(
        () => new Promise<SignedTypedDataCheck>(() => undefined),
      );

    await expect(
      verifyWithRetry({ verify, modal, isSessionActive }),
    ).resolves.toBe('cancelled');
  });

  it('a session ended during the first check asks nothing', async () => {
    const modal = makeModal();

    await expect(
      verifyWithRetry({
        verify: checks('unverified'),
        modal,
        isSessionActive: () => false,
      }),
    ).resolves.toBe('cancelled');
    expect(modal.askToRetry).not.toHaveBeenCalled();
    expect(modal.close).not.toHaveBeenCalled();
  });

  it.each(['valid', 'mismatch'] as const)(
    'a session ended during a retry leaves the next session modal alone on %s',
    async (result) => {
      let isActive = true;
      const modal = makeModal();
      const verify = vi
        .fn<() => Promise<SignedTypedDataCheck>>()
        .mockResolvedValueOnce('unverified')
        .mockImplementationOnce(async () => {
          isActive = false;
          return result;
        });

      await expect(
        verifyWithRetry({ verify, modal, isSessionActive: () => isActive }),
      ).resolves.toBe('cancelled');
      expect(modal.close).not.toHaveBeenCalled();
    },
  );
});
