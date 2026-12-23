import { STETH_RATE_SCALE, type StEthRate } from 'modules/lend';

import { STETH_DATA_UNAVAILABLE } from '../../collateral-tokens';
import { lendWithdrawCollateralFormResolver } from '../validation';
import { BELOW_MIN_WITHDRAWAL, EXCEEDS_AVAILABLE } from '../withdraw-rules';

import type {
  LendWithdrawCollateralFormData,
  LendWithdrawCollateralFormValues,
} from '../types';

vi.mock('@lidofinance/lido-app-ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@lidofinance/lido-app-ui')>()),
  toast: vi.fn(),
}));

const ETHER = 10n ** 18n;
const GAS_COST = ETHER / 100n;
// 1 wstETH = 1.25 stETH
const rate: StEthRate = {
  wstEthPerStEth: (STETH_RATE_SCALE * 4n) / 5n,
  stEthPerWstEth: (STETH_RATE_SCALE * 5n) / 4n,
};

const formData: LendWithdrawCollateralFormData = {
  tokens: { collateral: 'wstETH', stEth: 'stETH' },
  limit: { min: 2n * ETHER, max: 8n * ETHER, clearsInactive: true },
  stEthRate: rate,
  etherBalance: ETHER,
  getGasCost: () => GAS_COST,
  isSmartAccount: false,
};

const resolve = (
  values: Partial<LendWithdrawCollateralFormValues>,
  data: Partial<LendWithdrawCollateralFormData> | null = {},
) =>
  lendWithdrawCollateralFormResolver(
    { amount: 5n * ETHER, token: 'wstETH', ...values },
    { readData: data && (async () => ({ ...formData, ...data })) },
    { fields: {}, shouldUseNativeValidation: false },
  );

const amountErrorOf = async (...args: Parameters<typeof resolve>) =>
  (await resolve(...args)).errors.amount?.message;

describe('lendWithdrawCollateralFormResolver', () => {
  it('takes an amount within the limit, in either token', async () => {
    expect(await amountErrorOf({})).toBeUndefined();
    expect(await amountErrorOf({ amount: 8n * ETHER })).toBeUndefined();
    expect(
      await amountErrorOf({ token: 'stETH', amount: 10n * ETHER - 10n }),
    ).toBeUndefined();
  });

  it('refuses an amount over the limit', async () => {
    expect(await amountErrorOf({ amount: 8n * ETHER + 1n })).toBe(
      EXCEEDS_AVAILABLE,
    );
    expect(await amountErrorOf({ token: 'stETH', amount: 10n * ETHER })).toBe(
      EXCEEDS_AVAILABLE,
    );
  });

  it('refuses an amount under the minimum', async () => {
    expect(await amountErrorOf({ amount: ETHER })).toBe(BELOW_MIN_WITHDRAWAL);
    expect(await amountErrorOf({ token: 'stETH', amount: 2n * ETHER })).toBe(
      BELOW_MIN_WITHDRAWAL,
    );
  });

  it('takes any stETH amount worth a wei of collateral without a minimum', async () => {
    const open = { limit: { min: 0n, max: 8n * ETHER, clearsInactive: false } };

    expect(
      await amountErrorOf({ token: 'stETH', amount: 2n }, open),
    ).toBeUndefined();
  });

  it('names the limit before the gas, and the gas before the minimum', async () => {
    const noEther = { etherBalance: 0n };

    expect(await amountErrorOf({ amount: 9n * ETHER }, noEther)).toBe(
      EXCEEDS_AVAILABLE,
    );
    expect(await amountErrorOf({ amount: ETHER }, noEther)).toMatch(/gas/i);
  });

  it('does not check the gas of a wallet that can have it sponsored', async () => {
    expect(
      await amountErrorOf({}, { etherBalance: 0n, isSmartAccount: true }),
    ).toBeUndefined();
  });

  it('cannot check stETH without its rate', async () => {
    expect(
      await amountErrorOf({ token: 'stETH' }, { stEthRate: undefined }),
    ).toBe(STETH_DATA_UNAVAILABLE);
    // the collateral token does not need the rate
    expect(await amountErrorOf({}, { stEthRate: undefined })).toBeUndefined();
  });

  it('blocks while the position gives no limit', async () => {
    expect(
      (await resolve({}, { limit: undefined })).errors.amount,
    ).toBeDefined();
  });

  it('blocks a token the market does not have and a missing wallet', async () => {
    expect((await resolve({ token: 'USDC' })).errors.amount).toBeDefined();
    expect((await resolve({}, null)).errors.amount).toBeDefined();
  });

  it('asks for an amount', async () => {
    expect((await resolve({ amount: null })).errors.amount).toBeDefined();
  });
});
