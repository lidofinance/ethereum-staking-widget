import { INSUFFICIENT_CAPACITY, INSUFFICIENT_LIQUIDITY } from '../borrow-rules';
import { lendBorrowFormResolver } from '../validation';

import type { LendBorrowFormData, LendBorrowFormValues } from '../types';

vi.mock('@lidofinance/lido-app-ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@lidofinance/lido-app-ui')>()),
  toast: vi.fn(),
}));

const ETHER = 10n ** 18n;
const GAS_COST = ETHER / 100n;

const formData: LendBorrowFormData = {
  tokens: ['ETH', 'WETH'],
  limit: { max: 5n * ETHER, isLiquidityLimited: false },
  etherBalance: ETHER,
  getGasCost: () => GAS_COST,
  isSmartAccount: false,
};

const resolve = (
  values: Partial<LendBorrowFormValues>,
  data: Partial<LendBorrowFormData> | null = {},
) =>
  lendBorrowFormResolver(
    { amount: 2n * ETHER, token: 'ETH', ...values },
    { readData: data && (async () => ({ ...formData, ...data })) },
    { fields: {}, shouldUseNativeValidation: false },
  );

const amountErrorOf = async (...args: Parameters<typeof resolve>) =>
  (await resolve(...args)).errors.amount?.message;

describe('lendBorrowFormResolver', () => {
  it('takes an amount within the limit, in either token', async () => {
    expect(await amountErrorOf({})).toBeUndefined();
    expect(await amountErrorOf({ amount: 5n * ETHER })).toBeUndefined();
    expect(await amountErrorOf({ token: 'WETH' })).toBeUndefined();
  });

  it('names the collateral for an amount over what it backs', async () => {
    expect(await amountErrorOf({ amount: 5n * ETHER + 1n })).toBe(
      INSUFFICIENT_CAPACITY,
    );
  });

  it('names the market when it sets the limit', async () => {
    expect(
      await amountErrorOf(
        { amount: 3n * ETHER },
        { limit: { max: 2n * ETHER, isLiquidityLimited: true } },
      ),
    ).toBe(INSUFFICIENT_LIQUIDITY);
  });

  it('names the limit before the gas', async () => {
    const noEther = { etherBalance: 0n };

    expect(await amountErrorOf({ amount: 6n * ETHER }, noEther)).toBe(
      INSUFFICIENT_CAPACITY,
    );
    expect(await amountErrorOf({}, noEther)).toMatch(/gas/i);
  });

  it('does not check the gas of a wallet that can have it sponsored', async () => {
    expect(
      await amountErrorOf({}, { etherBalance: 0n, isSmartAccount: true }),
    ).toBeUndefined();
  });

  it('blocks while the position gives no limit', async () => {
    expect(
      (await resolve({}, { limit: undefined })).errors.amount,
    ).toBeDefined();
  });

  it('blocks a token the market does not lend and a missing wallet', async () => {
    expect((await resolve({ token: 'USDC' })).errors.amount).toBeDefined();
    expect((await resolve({}, null)).errors.amount).toBeDefined();
  });

  it('asks for an amount', async () => {
    expect((await resolve({ amount: null })).errors.amount).toBeDefined();
  });
});
