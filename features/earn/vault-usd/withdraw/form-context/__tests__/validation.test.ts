import { maxUint256 } from 'viem';

import { TOKEN_SYMBOLS } from 'consts/tokens';

import { usdVaultWithdrawFormResolver } from '../validation';

import type { UsdVaultWithdrawFormValues } from '../types';

vi.mock('@lidofinance/lido-app-ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@lidofinance/lido-app-ui')>()),
  toast: vi.fn(),
}));

// earnUSD has 18 decimals
const BALANCE = 10n ** 18n;

const resolve = (
  amount: bigint | null,
  sharesBalance: bigint | null,
  token: UsdVaultWithdrawFormValues['token'] = TOKEN_SYMBOLS.usdc,
) =>
  usdVaultWithdrawFormResolver(
    { amount, token },
    {
      readData: sharesBalance === null ? null : async () => ({ sharesBalance }),
    },
    { fields: {}, shouldUseNativeValidation: false },
  );

const messageOf = async (amount: bigint | null, balance: bigint | null) =>
  (await resolve(amount, balance)).errors.amount?.message;

describe('usdVaultWithdrawFormResolver', () => {
  it.each([TOKEN_SYMBOLS.usdc, TOKEN_SYMBOLS.usdt] as const)(
    'passes the whole balance with %s payout',
    async (token) => {
      const result = await resolve(BALANCE, BALANCE, token);
      expect(result.errors).toEqual({});
      expect(result.values).toEqual({ amount: BALANCE, token });
    },
  );

  it('asks for an amount', async () => {
    expect(await messageOf(null, BALANCE)).toBe('Enter amount');
    expect(await messageOf(0n, BALANCE)).toBe('Enter amount');
  });

  it('stops an amount the input cannot produce', async () => {
    expect(await messageOf(maxUint256 + 1n, BALANCE)).toBe(
      'earnUSD amount is not valid',
    );
  });

  it('stops dust: share conversion rounds it to zero', async () => {
    expect(await messageOf(99n, BALANCE)).toBe('Amount too small');
    expect(await messageOf(100n, BALANCE)).toBeUndefined();
  });

  it('stops an amount over the shares balance', async () => {
    expect(await messageOf(BALANCE + 1n, BALANCE)).toBe(
      'Insufficient earnUSD balance',
    );
  });

  it('stops a payout token with no redeem queue', async () => {
    const result = await resolve(
      BALANCE,
      BALANCE,
      TOKEN_SYMBOLS.usde as UsdVaultWithdrawFormValues['token'],
    );
    expect(result.errors.token).toBeDefined();
  });

  it('blocks submit silently without a wallet', async () => {
    const result = await resolve(BALANCE, null);
    expect(result.errors.amount?.type).toBe('WALLET_NOT_CONNECTED');
  });
});
