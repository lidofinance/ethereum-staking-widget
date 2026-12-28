import { maxUint256 } from 'viem';

import { ggvWithdrawalFormResolver } from '../validation';

import type { GGVWithdrawalFormData } from '../../types';

vi.mock('@lidofinance/lido-app-ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@lidofinance/lido-app-ui')>()),
  toast: vi.fn(),
}));

const GG = 10n ** 18n;
const AMOUNT = 10n * GG;

const DATA: GGVWithdrawalFormData = {
  sharesBalance: 20n * GG,
  withdrawCapacity: 100n * GG,
  minimumShares: 1n,
};

const resolve = (
  amount: bigint | null,
  data: Partial<GGVWithdrawalFormData> | null = {},
) =>
  ggvWithdrawalFormResolver(
    { amount },
    { readData: data === null ? null : async () => ({ ...DATA, ...data }) },
    { fields: {}, shouldUseNativeValidation: false },
  );

const messageOf = async (
  amount: bigint | null,
  data?: Partial<GGVWithdrawalFormData>,
) => (await resolve(amount, data)).errors.amount?.message;

describe('ggvWithdrawalFormResolver', () => {
  it('passes an amount within every limit', async () => {
    const result = await resolve(AMOUNT);
    expect(result.errors).toEqual({});
    expect(result.values).toEqual({ amount: AMOUNT });
  });

  it('asks for an amount', async () => {
    expect(await messageOf(null)).toBe('Enter amount');
    expect(await messageOf(0n)).toBe('Enter amount');
  });

  it('stops an amount the input cannot produce', async () => {
    expect(await messageOf(maxUint256 + 1n)).toBe('GG amount is not valid');
  });

  it('stops an amount under the vault minimum', async () => {
    expect(await messageOf(GG - 1n, { minimumShares: GG })).toBe(
      'Minimum amount is 1 GG',
    );
    expect(await messageOf(GG, { minimumShares: GG })).toBeUndefined();
  });

  it('stops an amount over the shares balance', async () => {
    expect(await messageOf(DATA.sharesBalance + 1n)).toBe(
      'Insufficient GG balance',
    );
  });

  it('stops an amount over the capacity', async () => {
    expect(await messageOf(AMOUNT, { withdrawCapacity: 5n * GG })).toBe(
      'You can withdraw up to 5.0 GG right now',
    );
  });

  it('checks the minimum before the balance and the balance before the capacity', async () => {
    expect(
      await messageOf(30n * GG, {
        minimumShares: 40n * GG,
        withdrawCapacity: GG,
      }),
    ).toBe('Minimum amount is 40 GG');
    expect(await messageOf(30n * GG, { withdrawCapacity: GG })).toBe(
      'Insufficient GG balance',
    );
  });

  // The balance and the amount stay the same, only the liquidity grows
  it('passes the same amount after the capacity grows', async () => {
    await resolve(AMOUNT, { withdrawCapacity: 5n * GG });
    const result = await resolve(AMOUNT, { withdrawCapacity: 15n * GG });
    expect(result.errors).toEqual({});
  });

  it.each([
    ['unknown', null],
    ['zero', 0n],
  ])('skips the capacity check when it is %s', async (_, withdrawCapacity) => {
    expect(await messageOf(AMOUNT, { withdrawCapacity })).toBeUndefined();
  });

  it('blocks submit silently without a wallet', async () => {
    const result = await resolve(AMOUNT, null);
    expect(result.errors.amount?.type).toBe('WALLET_NOT_CONNECTED');
  });
});
