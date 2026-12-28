import { renderHook } from 'shared/test-utils/tx-test-utils';
import { EventSubscription } from 'utils/event-subscription';

import { useSameAttemptRetry } from './use-same-attempt-retry';

const dispatchTransactionModal = vi.hoisted(() => vi.fn());

// a server render runs no effects, and the hook subscribes in one
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useEffect: (effect: () => void) => void effect(),
}));
vi.mock('shared/transaction-stage-modal', () => ({
  useTransactionStageModal: () => ({ dispatchTransactionModal }),
}));

const setup = () => {
  const form = { key: 'account-a:eth' };
  const modalRetryEvent = new EventSubscription();
  const submit = vi.fn(async () => true);
  const { retryEvent, rememberAttempt } = renderHook(() =>
    useSameAttemptRetry({
      retryEvent: modalRetryEvent,
      getAttemptKey: () => form.key,
    }),
  );
  retryEvent.subscribe(submit);
  return { form, submit, rememberAttempt, tryAgain: modalRetryEvent.fire };
};

describe('useSameAttemptRetry', () => {
  beforeEach(() => dispatchTransactionModal.mockClear());

  it('submits again while the form is the one that failed', async () => {
    const { submit, rememberAttempt, tryAgain } = setup();
    rememberAttempt();
    await expect(tryAgain()).resolves.toBe(true);
    expect(submit).toHaveBeenCalledTimes(1);
    expect(dispatchTransactionModal).not.toHaveBeenCalled();
  });

  it('closes the modal and submits nothing after the account or the pair changed', async () => {
    const { form, submit, rememberAttempt, tryAgain } = setup();
    rememberAttempt();
    form.key = 'account-b:eth';
    await expect(tryAgain()).resolves.toBe(false);
    expect(submit).not.toHaveBeenCalled();
    expect(dispatchTransactionModal).toHaveBeenCalledWith({ type: 'close' });
  });

  it('follows the latest submit', async () => {
    const { form, submit, rememberAttempt, tryAgain } = setup();
    rememberAttempt();
    form.key = 'account-a:weth';
    rememberAttempt();
    await tryAgain();
    expect(submit).toHaveBeenCalledTimes(1);
  });
});
