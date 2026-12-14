import { renderToStaticMarkup } from 'react-dom/server';
import { useForm, type FieldErrors } from 'react-hook-form';

import { REQUIRED_ERROR } from 'shared/validation';
import { DATA_UNAVAILABLE_ERROR } from 'shared/hook-form';

import { AmountCard } from '../amount-card';
import { ErrorBalance } from '../styles';

type Values = { amount: bigint | null };

const ONE = 10n ** 18n;
// its class is in the markup, its CSS is not
const RED = ErrorBalance.styledComponentId;

type UsdProps = { amountInUsd?: number; isUsdLoading?: boolean };

const render = (
  amount: bigint | null,
  errors?: FieldErrors<Values>,
  usdProps?: UsdProps,
) => {
  const Form = () => {
    const { control } = useForm<Values>({ defaultValues: { amount }, errors });
    return (
      <AmountCard
        control={control}
        name="amount"
        label="Stake amount"
        symbol="ETH"
        maxAmount={ONE}
        tokenSelector={null}
        inputTestId="stakeInput"
        {...usdProps}
      />
    );
  };
  return renderToStaticMarkup(<Form />);
};

const amountError = (
  type: string,
  message: string,
  payload?: Record<string, unknown>,
) => ({ amount: { type, message, payload } }) as FieldErrors<Values>;

const isInvalid = (html: string) => html.includes('aria-invalid="true"');

describe('AmountCard', () => {
  it('turns the card and the balance red for a balance error', () => {
    const html = render(
      2n * ONE,
      amountError('VALIDATE', 'Insufficient ETH balance', { balance: true }),
    );

    expect(isInvalid(html)).toBe(true);
    expect(html).toContain(RED);
    // the message is on the submit button
    expect(html).not.toContain('Insufficient ETH balance');
  });

  it('keeps the balance gray for another check of the amount', () => {
    const html = render(
      2n * ONE,
      amountError('VALIDATE', 'Minimum amount is 1 ETH'),
    );

    expect(isInvalid(html)).toBe(true);
    expect(html).not.toContain(RED);
  });

  it('does not mark an empty or zero amount', () => {
    expect(
      isInvalid(render(null, amountError(REQUIRED_ERROR, 'Enter amount'))),
    ).toBe(false);
    expect(isInvalid(render(0n, amountError('VALIDATE', 'stale')))).toBe(false);
  });

  it('does not mark a check that could not run', () => {
    expect(
      isInvalid(
        render(ONE, amountError('UNHANDLED', 'unknown validation error')),
      ),
    ).toBe(false);
    expect(
      isInvalid(
        render(
          ONE,
          amountError(DATA_UNAVAILABLE_ERROR, 'Could not load network data'),
        ),
      ),
    ).toBe(false);
  });

  describe('USD value', () => {
    // the value is the only text in the secondary slot
    const usdText = (html: string) => html.match(/>(\$[\d.,]+|-|N\/A)</)?.[1];

    it('shows the value', () => {
      expect(usdText(render(ONE, undefined, { amountInUsd: 3000 }))).toBe(
        '$3,000.00',
      );
    });

    it('shows "-" for an unknown value', () => {
      expect(usdText(render(ONE))).toBe('-');
    });

    it('shows a loader instead of the value while it loads', () => {
      const html = render(ONE, undefined, {
        amountInUsd: 3000,
        isUsdLoading: true,
      });
      expect(usdText(html)).toBeUndefined();
      expect(html).toContain('Skeleton-module');
    });
  });
});
