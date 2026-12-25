import { generalErrorTexts } from 'shared/error-texts';

import { EXCEEDS_DEBT } from '../repay-rules';
import { lendRepayFormResolver } from '../validation';

import type { LendRepayFormData, LendRepayFormValues } from '../types';

vi.mock('@lidofinance/lido-app-ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@lidofinance/lido-app-ui')>()),
  toast: vi.fn(),
}));

const ETHER = 10n ** 18n;
const GAS_COST = ETHER / 100n;

const formData: LendRepayFormData = {
  tokens: ['ETH', 'WETH'],
  debt: 5n * ETHER,
  loanTokenBalance: 100n * ETHER,
  etherBalance: 100n * ETHER,
  getGasCost: () => GAS_COST,
  isSmartAccount: false,
};

const resolve = (
  values: Partial<LendRepayFormValues>,
  data: Partial<LendRepayFormData> | null = {},
) =>
  lendRepayFormResolver(
    { amount: 2n * ETHER, token: 'WETH', chosenWholeDebt: null, ...values },
    { readData: data && (async () => ({ ...formData, ...data })) },
    { fields: {}, shouldUseNativeValidation: false },
  );

const amountErrorOf = async (...args: Parameters<typeof resolve>) =>
  (await resolve(...args)).errors.amount?.message;

describe('lendRepayFormResolver', () => {
  it('takes an amount within the debt and the wallet, in either token', async () => {
    expect(await amountErrorOf({})).toBeUndefined();
    expect(await amountErrorOf({ amount: 5n * ETHER })).toBeUndefined();
    expect(await amountErrorOf({ token: 'ETH' })).toBeUndefined();
  });

  it('refuses an amount over the debt', async () => {
    expect(await amountErrorOf({ amount: 5n * ETHER + 1n })).toBe(EXCEEDS_DEBT);
  });

  it('names the wallet before the debt', async () => {
    // over the debt and over the balance at once
    expect(
      await amountErrorOf({ amount: 6n * ETHER }, { loanTokenBalance: ETHER }),
    ).toMatch(/WETH/);
  });

  it('keeps the gas of a repay in native ETH out of the amount', async () => {
    const wallet = { etherBalance: 2n * ETHER };

    expect(
      await amountErrorOf({ token: 'ETH', amount: 2n * ETHER }, wallet),
    ).toBe(generalErrorTexts.form.insufficientGas(GAS_COST));
    expect(
      await amountErrorOf(
        { token: 'ETH', amount: 2n * ETHER - GAS_COST },
        wallet,
      ),
    ).toBeUndefined();
  });

  it('needs ETH for the gas of a repay in another token', async () => {
    expect(await amountErrorOf({}, { etherBalance: 0n })).toBe(
      generalErrorTexts.form.insufficientGas(GAS_COST),
    );
    expect(
      await amountErrorOf({}, { etherBalance: 0n, isSmartAccount: true }),
    ).toBeUndefined();
  });

  it('blocks while the position or the balance is not read', async () => {
    expect(
      (await resolve({}, { debt: undefined })).errors.amount,
    ).toBeDefined();
    expect(
      (await resolve({}, { loanTokenBalance: undefined })).errors.amount,
    ).toBeDefined();
  });

  it('blocks a token the market does not take and a missing wallet', async () => {
    expect(await amountErrorOf({ token: 'USDC' })).toBe(
      generalErrorTexts.form.networkDataUnavailable(),
    );
    expect((await resolve({}, null)).errors.amount).toBeDefined();
  });

  it('checks a repay in native ETH without a gas cost when it is not priced', async () => {
    const unpriced = { etherBalance: 2n * ETHER, getGasCost: () => undefined };

    expect(
      await amountErrorOf({ token: 'ETH', amount: 2n * ETHER }, unpriced),
    ).toBeUndefined();
  });

  it('names the gas for native ETH when the balance is under its cost', async () => {
    expect(
      await amountErrorOf(
        { token: 'ETH', amount: GAS_COST / 2n },
        { etherBalance: GAS_COST / 2n },
      ),
    ).toBe(generalErrorTexts.form.insufficientGas(GAS_COST));
  });

  it('asks for an amount', async () => {
    expect((await resolve({ amount: null })).errors.amount).toBeDefined();
  });
});
