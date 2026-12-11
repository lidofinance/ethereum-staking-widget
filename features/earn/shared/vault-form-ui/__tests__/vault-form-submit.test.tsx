import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FormProvider, useForm, type FieldErrors } from 'react-hook-form';

import { VaultFormSubmit } from '../vault-form-submit';

const state = vi.hoisted(() => ({
  isWalletConnected: true,
  isSupportedChain: true,
}));

vi.mock('modules/web3', () => ({
  useDappStatus: () => ({
    isWalletConnected: state.isWalletConnected,
    isSupportedChain: state.isSupportedChain,
    isDappActive: true,
  }),
}));
vi.mock('shared/wallet/connect/use-connect-wallet', () => ({
  useConnectWallet: () => ({
    isWalletConnectionAllowed: true,
    handleConnect: vi.fn(),
  }),
}));

type Values = { amount: bigint | null; token: string };

const Form = ({
  amount,
  errors,
  children,
}: {
  amount: bigint | null;
  errors?: FieldErrors<Values>;
  children: ReactNode;
}) => {
  const methods = useForm<Values>({
    defaultValues: { amount, token: 'ETH' },
    errors,
  });
  return <FormProvider {...methods}>{children}</FormProvider>;
};

type Props = Partial<Parameters<typeof VaultFormSubmit>[0]>;

const render = (
  amount: bigint | null,
  props: Props = {},
  errors?: FieldErrors<Values>,
) =>
  renderToStaticMarkup(
    <Form amount={amount} errors={errors}>
      <VaultFormSubmit action="deposit" isVaultAvailable {...props}>
        Deposit ETH
      </VaultFormSubmit>
    </Form>,
  );

const amountError = (message: string, payload?: object) =>
  ({
    amount: { type: 'VALIDATE', message, payload },
  }) as FieldErrors<Values>;

const text = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

describe('VaultFormSubmit', () => {
  beforeEach(() => {
    state.isWalletConnected = true;
    state.isSupportedChain = true;
  });

  it('asks to connect a wallet', () => {
    state.isWalletConnected = false;
    const html = render(null);
    expect(html).toContain('data-testid="connectBtn"');
    expect(text(html)).toContain('Connect wallet');
  });

  it('asks for an amount while the field is empty', () => {
    const html = render(null);
    expect(text(html)).toContain('Enter amount');
    expect(html).toMatch(/<button[^>]*disabled/);
  });

  it('shows the action label when the amount is set', () => {
    const html = render(1n);
    expect(text(html)).toContain('Deposit ETH');
    expect(html).toContain('type="submit"');
    expect(html).not.toMatch(/<button[^>]*disabled/);
  });

  it('asks to switch the chain when the vault is not available', () => {
    const html = render(1n, { isVaultAvailable: false });
    expect(text(html)).toContain('Switch to Ethereum Mainnet');
  });

  it('keeps the label but disables the button when the action is paused', () => {
    const html = render(1n, { disabled: true });
    expect(text(html)).toContain('Deposit ETH');
    expect(html).toMatch(/<button[^>]*disabled/);
  });

  it('disables the button for a locked token', () => {
    const html = render(1n, { lockedTooltip: 'Pending request' });
    expect(text(html)).toContain('Deposit ETH');
    expect(html).toMatch(/<button[^>]*disabled/);
  });

  it('shows the security note by default', () => {
    expect(text(render(null))).toContain(
      'Depositor protection extended with Firelight',
    );
  });

  it('hides the security note when asked', () => {
    expect(text(render(null, { showSecurityNote: false }))).not.toContain(
      'Firelight',
    );
  });

  it('puts a short amount error on the disabled button', () => {
    const html = render(
      20n,
      {},
      amountError('Insufficient ETH balance', { reason: 'balance' }),
    );
    expect(text(html)).toContain('Insufficient ETH balance');
    expect(text(html)).not.toContain('Deposit ETH');
    expect(html).toMatch(/<button[^>]*disabled/);
    expect(html).not.toContain('data-testid="form-message"');
  });

  it('explains a limit above the button', () => {
    const html = render(
      20n,
      {},
      amountError('Exceeds vault capacity', {
        reason: 'capacity',
        details: 'The vault can accept up to 5 ETH right now.',
      }),
    );
    expect(text(html)).toContain('Exceeds vault capacity');
    expect(html).toContain('data-testid="form-message"');
    expect(text(html)).toContain('The vault can accept up to 5 ETH right now.');
  });

  it('asks for an amount instead of an error for "0"', () => {
    const html = render(0n, {}, amountError('Enter ETH amount greater than 0'));
    expect(text(html)).toContain('Enter amount');
    expect(html).not.toContain('data-testid="form-message"');
  });

  it('keeps the label and explains a blocked action', () => {
    const html = render(1n, {
      disabled: true,
      blockedMessage: 'Deposits are currently paused.',
    });
    expect(text(html)).toContain('Not possible to deposit');
    expect(text(html)).toContain('Deposits are currently paused.');
    expect(text(html)).toContain('Deposit ETH');
    expect(html).toMatch(/<button[^>]*disabled/);
  });

  it('keeps the button on after a failed validation', () => {
    const html = render(
      1n,
      {},
      {
        token: { type: 'UNHANDLED', message: 'unknown validation error' },
      },
    );
    expect(text(html)).toContain('Not possible to deposit');
    expect(text(html)).toContain('An error occurred. Please try again later.');
    expect(html).not.toMatch(/<button[^>]*disabled/);
  });
});
