import {
  INSUFFICIENT_DEPOSIT,
  LIQUIDITY_LIMITED,
  lendWithdrawFormResolver,
} from '../validation';

import type { LendWithdrawFormData, LendWithdrawFormValues } from '../types';

vi.mock('@lidofinance/lido-app-ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@lidofinance/lido-app-ui')>()),
  toast: vi.fn(),
}));

const ETHER = 10n ** 18n;
const GAS_COST = ETHER / 100n;

const formData: LendWithdrawFormData = {
  supplyAssets: 10n * ETHER,
  supplyShares: 9n * ETHER,
  maxWithdraw: 10n * ETHER,
  maxRedeem: 9n * ETHER,
  etherBalance: ETHER,
  getGasCost: () => GAS_COST,
  isSmartAccount: false,
};

const resolve = (
  values: Partial<LendWithdrawFormValues>,
  data: Partial<LendWithdrawFormData> | null = {},
) =>
  lendWithdrawFormResolver(
    { amount: ETHER, token: 'ETH', ...values },
    { readData: data && (async () => ({ ...formData, ...data })) },
    { fields: {}, shouldUseNativeValidation: false },
  );

const amountErrorOf = async (...args: Parameters<typeof resolve>) =>
  (await resolve(...args)).errors.amount?.message;

describe('lendWithdrawFormResolver', () => {
  it('accepts an amount up to the whole deposit', async () => {
    expect(await amountErrorOf({})).toBeUndefined();
    expect(await amountErrorOf({ amount: 10n * ETHER })).toBeUndefined();
  });

  it('refuses more than the deposit', async () => {
    expect(await amountErrorOf({ amount: 10n * ETHER + 1n })).toBe(
      INSUFFICIENT_DEPOSIT,
    );
  });

  it('stops at what the vault pays out now', async () => {
    const limited = { maxWithdraw: 4n * ETHER, maxRedeem: 3n * ETHER };

    expect(
      await amountErrorOf({ amount: 4n * ETHER }, limited),
    ).toBeUndefined();
    expect(await amountErrorOf({ amount: 4n * ETHER + 1n }, limited)).toBe(
      LIQUIDITY_LIMITED,
    );
  });

  it('does not block on vault limits that are not read', async () => {
    expect(
      await amountErrorOf(
        { amount: 10n * ETHER },
        { maxWithdraw: undefined, maxRedeem: undefined },
      ),
    ).toBeUndefined();
  });

  it('needs ETH for the gas, whatever the token of the payout', async () => {
    const noGas = { etherBalance: GAS_COST - 1n };

    expect(await amountErrorOf({}, noGas)).toBeDefined();
    expect(await amountErrorOf({ token: 'WETH' }, noGas)).toBeDefined();
    expect(
      await amountErrorOf({}, { ...noGas, isSmartAccount: true }),
    ).toBeUndefined();
  });

  it('does not check the gas against an ETH balance that is not read', async () => {
    expect(
      await amountErrorOf({}, { etherBalance: undefined }),
    ).toBeUndefined();
  });

  it('blocks with bad debt until the vault limits are read', async () => {
    const unread = { maxWithdraw: undefined, maxRedeem: undefined };

    expect(await amountErrorOf({}, unread)).toBeUndefined();
    expect(
      (await resolve({}, { ...unread, hasBadDebt: true })).errors.amount,
    ).toBeDefined();
  });

  it('blocks when the deposit is not read', async () => {
    expect(await amountErrorOf({}, { supplyAssets: undefined })).toBeDefined();
  });

  it('blocks without a wallet', async () => {
    expect((await resolve({}, null)).errors.amount).toBeDefined();
  });
});
