import type { ResolverOptions } from 'react-hook-form';

import { GGVWithdrawalFormValidationResolver } from '../validation';
import type {
  GGVWithdrawalFormAsyncValidationContext,
  GGVWithdrawalFormValues,
} from '../../types';

const GG = 10n ** 18n;
const BALANCE = 20n * GG;
const AMOUNT = 10n * GG;

const validate = (maxWithdrawal: bigint | null) => {
  const asyncValue: GGVWithdrawalFormAsyncValidationContext = {
    balance: BALANCE,
    maxWithdrawal,
    minWithdrawal: 1n,
  };
  return GGVWithdrawalFormValidationResolver(
    { amount: AMOUNT },
    { isWalletActive: true, asyncContext: Promise.resolve(asyncValue) },
    {} as ResolverOptions<GGVWithdrawalFormValues>,
  );
};

describe('GGVWithdrawalFormValidationResolver capacity', () => {
  it('rejects an amount above the capacity', async () => {
    const result = await validate(5n * GG);
    expect(result.errors.amount).toMatchObject({
      type: 'VALIDATE',
      message: 'Exceeds vault capacity',
      payload: { reason: 'capacity' },
    });
  });

  // The balance and the amount stay the same, only the liquidity grows.
  // VaultAmountInput runs this check again, see getRevalidationKey.
  it('accepts the same amount after the capacity grows', async () => {
    await validate(5n * GG);

    const result = await validate(15n * GG);

    expect(result.errors).toEqual({});
    expect(result.values).toEqual({ amount: AMOUNT });
  });
});
