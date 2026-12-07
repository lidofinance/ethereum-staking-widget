import { renderToStaticMarkup } from 'react-dom/server';
import { FormProvider, useForm, type FieldErrors } from 'react-hook-form';

import { VaultAmountInput } from '../vault-amount-input';

type Values = { amount: bigint | null };

const render = (amount: bigint | null, errors?: FieldErrors<Values>) => {
  const Form = () => {
    const methods = useForm<Values>({ defaultValues: { amount }, errors });
    return (
      <FormProvider {...methods}>
        <VaultAmountInput
          label="Deposit"
          decimals={18}
          maxAmount={10n ** 18n}
          balance="1 ETH"
          tokenSelector={null}
          testId="deposit-input"
        />
      </FormProvider>
    );
  };
  return renderToStaticMarkup(<Form />);
};

const amountError = (message: string, payload?: object) =>
  ({ amount: { type: 'VALIDATE', message, payload } }) as FieldErrors<Values>;

describe('VaultAmountInput', () => {
  it('turns the card red and keeps the message off the card', () => {
    const html = render(
      2n * 10n ** 18n,
      amountError('Insufficient ETH balance', { reason: 'balance' }),
    );
    expect(html).toContain('aria-invalid="true"');
    expect(html).not.toContain('Insufficient ETH balance');
  });

  it('shows no error for an empty field', () => {
    const html = render(null, amountError(''));
    expect(html).not.toContain('aria-invalid="true"');
  });

  it('shows no error for "0"', () => {
    const html = render(0n, amountError('Enter ETH amount greater than 0'));
    expect(html).not.toContain('aria-invalid="true"');
  });

  it('ignores a failed validation', () => {
    const html = render(10n, {
      amount: { type: 'UNHANDLED', message: 'unknown validation error' },
    });
    expect(html).not.toContain('aria-invalid="true"');
  });
});
