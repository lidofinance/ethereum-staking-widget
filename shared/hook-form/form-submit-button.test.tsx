import { renderToStaticMarkup } from 'react-dom/server';
import type { MouseEvent } from 'react';
import type { FormState } from 'react-hook-form';

import { CHAINS } from 'consts/chains';
import { ConnectButton } from 'shared/wallet';
import { REQUIRED_ERROR } from 'shared/validation';
import { VALIDATION_ERROR_TYPE } from 'shared/validation/validation-error';

import { FormStatusContext, type FormStatus } from './form-status';
import { FormSubmitButton } from './form-submit-button';
import { DATA_UNAVAILABLE_ERROR } from './use-submit-error';

type Values = { amount: bigint | null; token: string };
type SubmitFormState = Pick<
  FormState<Values>,
  'disabled' | 'errors' | 'isSubmitting' | 'isValidating'
>;

const { useFormState, useDappStatus, reopenTransactionModal } = vi.hoisted(
  () => ({
    useFormState: vi.fn<() => SubmitFormState>(),
    useDappStatus: vi.fn(),
    reopenTransactionModal: vi.fn(),
  }),
);

vi.mock('react-hook-form', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-hook-form')>()),
  useFormState,
}));
vi.mock('modules/web3', async () => ({
  getPrettyChainName: (await import('modules/web3/consts/chains'))
    .getPrettyChainName,
  useDappStatus,
}));
vi.mock('shared/wallet', async () => ({
  ConnectButton: vi.fn(
    (await import('shared/wallet/connect-button/connect-button')).ConnectButton,
  ),
}));
vi.mock('shared/wallet/connect/use-connect-wallet', () => ({
  useConnectWallet: () => ({ handleConnect: vi.fn() }),
}));
vi.mock('shared/transaction-stage-modal', () => ({
  useTransactionStageModal: () => ({ reopenTransactionModal }),
}));

const connected = {
  isWalletConnected: true,
  isChainMatched: true,
  canSwitchChain: true,
  chainId: CHAINS.Mainnet,
};
const submitLabel = 'Deposit ETH';
const warning = 'Your deposit can take several minutes.';
const paused = 'Deposits are currently paused. Please try again later.';
const disabledButton = /<button[^>]*\bdisabled(?:=|\s|>)/;

const render = (state: Partial<SubmitFormState> = {}, status?: FormStatus) => {
  useFormState.mockReturnValue({
    disabled: false,
    errors: {},
    isSubmitting: false,
    isValidating: false,
    ...state,
  });
  return renderToStaticMarkup(
    <FormStatusContext.Provider value={status ?? { hasWallet: true }}>
      <FormSubmitButton<Values>
        errorFields={['amount', 'token']}
        operationLabel="deposit"
        warning={warning}
      >
        {submitLabel}
      </FormSubmitButton>
    </FormStatusContext.Provider>,
  );
};

// Use split, not replace. CodeQL reads replace as HTML sanitization and flags it.
const buttonText = (html: string) =>
  html
    .match(/<button\b[^>]*>(.*?)<\/button>/s)?.[1]
    .split(/<[^>]*>/)
    .join('');

describe('FormSubmitButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useDappStatus.mockReturnValue(connected);
  });

  it('lets the user connect without showing a blocking reason', () => {
    useDappStatus.mockReturnValue({ ...connected, isWalletConnected: false });
    const html = render({}, { hasWallet: false, disabledReason: paused });

    expect(buttonText(html)).toBe('Connect wallet');
    expect(html).toMatch(/<button[^>]*type="button"/);
    expect(html).not.toMatch(disabledButton);
    expect(html).not.toContain(paused);
  });

  it('lets the user switch to the required chain while the vault is unavailable', () => {
    useDappStatus.mockReturnValue({ ...connected, isChainMatched: false });
    const html = render(
      {},
      { hasWallet: false, disabledReason: 'Temporarily unavailable' },
    );

    expect(buttonText(html)).toBe('Switch to Ethereum');
    expect(html).toMatch(/<button[^>]*type="button"/);
    expect(html).not.toMatch(disabledButton);
  });

  it('enables submit before validation reports an error', () => {
    const html = render();

    expect(buttonText(html)).toBe(submitLabel);
    expect(html).toMatch(/<button[^>]*type="submit"/);
    expect(html).not.toMatch(disabledButton);
    expect(html).toContain(warning);
  });

  it('disables submit when the form is disabled', () => {
    const html = render({ disabled: true });

    expect(buttonText(html)).toBe(submitLabel);
    expect(html).toMatch(disabledButton);
  });

  it.each([
    { type: REQUIRED_ERROR, message: 'Enter amount' },
    {
      type: VALIDATION_ERROR_TYPE.validate,
      message: 'Insufficient ETH balance',
    },
  ])('shows "$message" on the disabled button', (amount) => {
    const html = render({ errors: { amount } });

    expect(buttonText(html)).toBe(amount.message);
    expect(html).toMatch(disabledButton);
    expect(html).not.toContain('Not possible to deposit');
  });

  it.each([
    ['paused deposits', paused],
    ['a locked token', 'You already have a pending request in wstETH.'],
  ])(
    'shows the reason for %s above the disabled button',
    (_reason, message) => {
      const html = render(
        {
          errors: { amount: { type: REQUIRED_ERROR, message: 'Enter amount' } },
        },
        { hasWallet: true, disabledReason: message },
      );

      expect(buttonText(html)).toBe(submitLabel);
      expect(html).toMatch(disabledButton);
      expect(html).toContain(`role="status">${message}`);
      expect(html.split('Not possible to deposit')[1]).toContain(message);
      expect(html).not.toContain(warning);
      expect(html).not.toContain('Enter amount');
    },
  );

  it('is held while a check of the form runs', () => {
    const html = render({}, { hasWallet: true, isChecking: true });

    expect(buttonText(html)).toBe(submitLabel);
    expect(html).toMatch(disabledButton);
  });

  it('uses a short blocking reason as the button label', () => {
    const html = render(
      {},
      { hasWallet: true, disabledReason: 'Checking your region' },
    );

    expect(buttonText(html)).toBe('Checking your region');
    expect(html).toMatch(disabledButton);
    expect(html).not.toContain('Not possible to deposit');
  });

  it('shows a long validation error above the button in place of its warning', () => {
    const message = 'The vault can accept up to 5 ETH right now.';
    const html = render({
      errors: { amount: { type: VALIDATION_ERROR_TYPE.validate, message } },
    });

    expect(buttonText(html)).toBe(submitLabel);
    expect(html).toMatch(disabledButton);
    expect(html.split('Not possible to deposit')[1]).toContain(message);
    expect(html).not.toContain(warning);
  });

  it('uses the first error in the field order set by the form', () => {
    const html = render({
      errors: {
        token: {
          type: VALIDATION_ERROR_TYPE.validate,
          message: 'Invalid token',
        },
        amount: { type: REQUIRED_ERROR, message: 'Enter amount' },
      },
    });

    expect(buttonText(html)).toBe('Enter amount');
  });

  it.each([DATA_UNAVAILABLE_ERROR, VALIDATION_ERROR_TYPE.unhandled])(
    'keeps submit enabled after a %s error',
    (type) => {
      const message = 'Could not load network data. Please try again';
      const html = render({ errors: { amount: { type, message } } });

      expect(buttonText(html)).toBe(submitLabel);
      expect(html).not.toMatch(disabledButton);
      expect(html).not.toContain(message);
    },
  );

  it('disables the loading button while validation runs', () => {
    const html = render({ isValidating: true });

    expect(vi.mocked(ConnectButton).mock.lastCall?.[0].loading).toBe(true);
    expect(html).toMatch(disabledButton);
  });

  it('reopens the transaction modal without submitting again', () => {
    const html = render(
      { isSubmitting: true },
      { hasWallet: true, disabledReason: paused },
    );

    expect(html).not.toMatch(disabledButton);
    const props = vi.mocked(ConnectButton).mock.lastCall?.[0];
    expect(props?.loading).toBe(true);
    const preventDefault = vi.fn();
    const event: Pick<MouseEvent<HTMLButtonElement>, 'preventDefault'> = {
      preventDefault,
    };
    props?.onClick?.(event as MouseEvent<HTMLButtonElement>);

    expect(preventDefault).toHaveBeenCalledOnce();
    expect(reopenTransactionModal).toHaveBeenCalledOnce();
  });
});
