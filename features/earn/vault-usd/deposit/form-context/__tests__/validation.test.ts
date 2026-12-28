import { maxUint256, parseUnits } from 'viem';

import { TOKEN_SYMBOLS } from 'consts/tokens';

import { usdVaultDepositFormResolver } from '../validation';

import type { USDDepositFormData, USDDepositFormValues } from '../types';

vi.mock('@lidofinance/lido-app-ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@lidofinance/lido-app-ui')>()),
  toast: vi.fn(),
}));

const { usdc, usdt, usde } = TOKEN_SYMBOLS;

// USDC and USDT have 6 decimals, USDe has 18
const BALANCES: USDDepositFormData['balances'] = {
  [usdc]: parseUnits('10', 6),
  [usdt]: parseUnits('20', 6),
  [usde]: parseUnits('30', 18),
};

const resolve = (
  values: Partial<USDDepositFormValues>,
  balances: USDDepositFormData['balances'] | null = BALANCES,
) =>
  usdVaultDepositFormResolver(
    { amount: null, token: usdc, referral: null, ...values },
    { readData: balances === null ? null : async () => ({ balances }) },
    { fields: {}, shouldUseNativeValidation: false },
  );

const messageOf = async (
  amount: bigint | null,
  token: USDDepositFormValues['token'] = usdc,
) => (await resolve({ amount, token })).errors.amount?.message;

describe('usdVaultDepositFormResolver', () => {
  it('passes the whole balance and keeps the referral', async () => {
    const referral = '0x0000000000000000000000000000000000000001';
    const result = await resolve({ amount: BALANCES[usdc], referral });
    expect(result.errors).toEqual({});
    expect(result.values).toEqual({
      amount: BALANCES[usdc],
      token: usdc,
      referral,
    });
  });

  it('asks for an amount', async () => {
    expect(await messageOf(null)).toBe('Enter amount');
    expect(await messageOf(0n)).toBe('Enter amount');
  });

  it('stops an amount the input cannot produce', async () => {
    expect(await messageOf(maxUint256 + 1n, usdt)).toBe(
      'USDT amount is not valid',
    );
  });

  it('stops dust', async () => {
    expect(await messageOf(99n)).toBe('Amount too small');
    expect(await messageOf(100n)).toBeUndefined();
  });

  it.each([
    [usdc, BALANCES[usdc]],
    [usdt, BALANCES[usdt]],
    [usde, BALANCES[usde]],
  ] as const)('stops an amount over the %s balance', async (token, balance) => {
    expect(await messageOf(balance, token)).toBeUndefined();
    expect(await messageOf(balance + 1n, token)).toBe(
      `Insufficient ${token} balance`,
    );
  });

  it('checks the balance of the chosen token only', async () => {
    // 15 USDC is over the USDC balance, but under the USDT balance
    const amount = parseUnits('15', 6);
    expect(await messageOf(amount, usdc)).toBe('Insufficient USDC balance');
    expect(await messageOf(amount, usdt)).toBeUndefined();
  });

  it('stops a token the vault does not accept', async () => {
    const result = await resolve({
      amount: BALANCES[usdc],
      token: TOKEN_SYMBOLS.steth as USDDepositFormValues['token'],
    });
    expect(result.errors.token).toBeDefined();
  });

  it('blocks submit silently without a wallet', async () => {
    const result = await resolve({ amount: BALANCES[usdc] }, null);
    expect(result.errors.amount?.type).toBe('WALLET_NOT_CONNECTED');
  });
});
