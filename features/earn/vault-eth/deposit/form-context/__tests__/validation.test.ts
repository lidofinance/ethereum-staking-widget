import { maxUint256 } from 'viem';

import { TOKEN_SYMBOLS } from 'consts/tokens';

import { ethVaultDepositFormResolver } from '../validation';

import type { EthVaultDepositBalances } from '../../hooks/use-deposit-balance';
import type { EthDepositTokenSymbolForm } from '../../../types';

vi.mock('@lidofinance/lido-app-ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@lidofinance/lido-app-ui')>()),
  toast: vi.fn(),
}));

const ONE = 10n ** 18n;

// a different balance per token, so a check on the wrong token fails
const BALANCES: EthVaultDepositBalances = {
  [TOKEN_SYMBOLS.eth]: 1n * ONE,
  [TOKEN_SYMBOLS.weth]: 2n * ONE,
  [TOKEN_SYMBOLS.wsteth]: 3n * ONE,
  [TOKEN_SYMBOLS.steth]: 4n * ONE,
};

const resolve = (
  amount: bigint | null,
  token: EthDepositTokenSymbolForm = TOKEN_SYMBOLS.eth,
  balances: EthVaultDepositBalances | null = BALANCES,
  referral: string | null = null,
) =>
  ethVaultDepositFormResolver(
    { amount, token, referral },
    { readData: balances === null ? null : async () => ({ balances }) },
    { fields: {}, shouldUseNativeValidation: false },
  );

const messageOf = async (
  amount: bigint | null,
  token?: EthDepositTokenSymbolForm,
) => (await resolve(amount, token)).errors.amount?.message;

describe('ethVaultDepositFormResolver', () => {
  it('passes the whole balance and keeps the token and referral', async () => {
    const referral = '0x00000000000000000000000000000000000000bb';
    const result = await resolve(
      4n * ONE,
      TOKEN_SYMBOLS.steth,
      BALANCES,
      referral,
    );
    expect(result.errors).toEqual({});
    expect(result.values).toEqual({
      amount: 4n * ONE,
      token: TOKEN_SYMBOLS.steth,
      referral,
    });
  });

  it('asks for an amount', async () => {
    expect(await messageOf(null)).toBe('Enter amount');
    expect(await messageOf(0n)).toBe('Enter amount');
  });

  it('stops an amount the input cannot produce', async () => {
    expect(await messageOf(maxUint256 + 1n, TOKEN_SYMBOLS.wsteth)).toBe(
      'wstETH amount is not valid',
    );
  });

  it('stops dust: on-chain conversion rounds it to zero', async () => {
    expect(await messageOf(99n)).toBe('Amount too small');
    expect(await messageOf(100n)).toBeUndefined();
  });

  it.each([
    [TOKEN_SYMBOLS.eth, 1n * ONE],
    [TOKEN_SYMBOLS.weth, 2n * ONE],
    [TOKEN_SYMBOLS.wsteth, 3n * ONE],
    [TOKEN_SYMBOLS.steth, 4n * ONE],
  ] as const)(
    'checks the amount against the %s balance',
    async (token, balance) => {
      expect(await messageOf(balance, token)).toBeUndefined();
      expect(await messageOf(balance + 1n, token)).toBe(
        `Insufficient ${token} balance`,
      );
    },
  );

  it('rejects a token the form does not offer', async () => {
    const result = await resolve(
      ONE,
      'DAI' as unknown as EthDepositTokenSymbolForm,
    );
    expect(result.errors.token).toBeDefined();
  });

  it('blocks submit silently without a wallet', async () => {
    const result = await resolve(ONE, TOKEN_SYMBOLS.eth, null);
    expect(result.errors.amount?.type).toBe('WALLET_NOT_CONNECTED');
  });
});
