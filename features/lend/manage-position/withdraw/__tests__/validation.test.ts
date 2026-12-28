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
  blockedExit: undefined,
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

  it('stops at what the vault releases now', async () => {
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

  it('needs ETH for the gas, whatever the token to receive', async () => {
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

describe('lendWithdrawFormResolver: over the liquidity', () => {
  const limited = {
    maxWithdraw: 4n * ETHER,
    maxRedeem: 3n * ETHER,
    hasFallbackExit: true,
  };

  it('takes an amount over the liquidity, up to the whole deposit', async () => {
    expect(
      await amountErrorOf({ amount: 5n * ETHER }, limited),
    ).toBeUndefined();
    expect(
      await amountErrorOf({ amount: 10n * ETHER }, limited),
    ).toBeUndefined();
  });

  it('stops at the liquidity while the market has bad debt', async () => {
    expect(
      await amountErrorOf(
        { amount: 5n * ETHER },
        { ...limited, hasBadDebt: true },
      ),
    ).toBe(LIQUIDITY_LIMITED);
  });

  it('refuses the amount whose exit cannot be sent, with the reason', async () => {
    const message = 'Nothing can be withdrawn over the liquidity now';
    const blocked = {
      ...limited,
      blockedExit: { amount: 5n * ETHER, message },
    };

    expect(await amountErrorOf({ amount: 5n * ETHER }, blocked)).toBe(message);
    expect(
      await amountErrorOf({ amount: 6n * ETHER }, blocked),
    ).toBeUndefined();
  });

  it('checks the gas of the route the amount takes', async () => {
    const getGasCost = vi.fn(() => GAS_COST);

    await resolve({ amount: 5n * ETHER }, { ...limited, getGasCost });
    await resolve({ amount: 4n * ETHER }, { ...limited, getGasCost });

    expect(getGasCost.mock.calls).toEqual([
      ['ETH', true],
      ['ETH', false],
    ]);
  });
});
