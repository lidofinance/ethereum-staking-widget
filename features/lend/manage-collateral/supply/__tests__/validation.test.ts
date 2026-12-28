import { STETH_RATE_SCALE, type StEthRate } from 'modules/lend';

import { STETH_DATA_UNAVAILABLE } from '../../collateral-tokens';
import {
  MATURATION_THRESHOLD_NOT_REACHED,
  getMinimumDepositText,
} from '../supply-rules';
import { lendSupplyCollateralFormResolver } from '../validation';

import type {
  LendSupplyCollateralFormData,
  LendSupplyCollateralFormValues,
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

const formData: LendSupplyCollateralFormData = {
  tokens: { collateral: 'wstETH', stEth: 'stETH' },
  collateralBalance: 100n * ETHER,
  stEth: { balance: 100n * ETHER, rate },
  etherBalance: ETHER,
  buckets: { active: 0n, activating: 0n, dust: 0n },
  minDeposit: ETHER,
  minActivation: 10n * ETHER,
  hasInstantActivation: false,
  collateralDecimals: 18,
  getGasCost: () => GAS_COST,
  isSmartAccount: false,
};

const resolve = (
  values: Partial<LendSupplyCollateralFormValues>,
  data: Partial<LendSupplyCollateralFormData> | null = {},
) =>
  lendSupplyCollateralFormResolver(
    { amount: 10n * ETHER, token: 'wstETH', ...values },
    { readData: data && (async () => ({ ...formData, ...data })) },
    { fields: {}, shouldUseNativeValidation: false },
  );

const amountErrorOf = async (...args: Parameters<typeof resolve>) =>
  (await resolve(...args)).errors.amount?.message;

describe('lendSupplyCollateralFormResolver', () => {
  it('takes a first deposit at the maturation threshold', async () => {
    expect(await amountErrorOf({})).toBeUndefined();
  });

  it('refuses a first deposit under the maturation threshold', async () => {
    expect(await amountErrorOf({ amount: 3n * ETHER })).toBe(
      MATURATION_THRESHOLD_NOT_REACHED,
    );
  });

  it('names the minimum deposit in the token of the form', async () => {
    expect(await amountErrorOf({ amount: ETHER - 1n })).toBe(
      getMinimumDepositText('1', 'wstETH'),
    );
    // 1 wstETH needs a little over 1.25 stETH; the text rounds it up
    expect(await amountErrorOf({ token: 'stETH', amount: ETHER })).toBe(
      getMinimumDepositText('1.2501', 'stETH'),
    );
  });

  it('takes a small top-up of matured collateral', async () => {
    expect(
      await amountErrorOf(
        { amount: 2n * ETHER },
        { buckets: { active: 20n * ETHER, activating: 0n, dust: 0n } },
      ),
    ).toBeUndefined();
  });

  it('judges a stETH amount by the wstETH it becomes', async () => {
    // 12.5 stETH is 10 wstETH less the room of the transfer
    expect(
      await amountErrorOf({ token: 'stETH', amount: (25n * ETHER) / 2n }),
    ).toBe(MATURATION_THRESHOLD_NOT_REACHED);
    expect(
      await amountErrorOf({ token: 'stETH', amount: 13n * ETHER }),
    ).toBeUndefined();
  });

  it('applies instant activation to the collateral token only', async () => {
    const instant = { hasInstantActivation: true };

    expect(await amountErrorOf({ amount: 1n }, instant)).toBeUndefined();
    expect(
      await amountErrorOf({ token: 'stETH', amount: 3n * ETHER }, instant),
    ).toBe(MATURATION_THRESHOLD_NOT_REACHED);
  });

  it('checks the balance of the chosen token', async () => {
    expect(
      await amountErrorOf({}, { collateralBalance: 10n * ETHER - 1n }),
    ).toMatch(/wstETH/);
    expect(
      await amountErrorOf(
        { token: 'stETH', amount: 13n * ETHER },
        { stEth: { balance: 12n * ETHER, rate } },
      ),
    ).toMatch(/stETH/);
  });

  it('says when stETH or its rate is not read', async () => {
    expect(await amountErrorOf({ token: 'stETH' }, { stEth: undefined })).toBe(
      STETH_DATA_UNAVAILABLE,
    );
    // the collateral token itself does not need it
    expect(await amountErrorOf({}, { stEth: undefined })).toBeUndefined();
  });

  it('needs ETH for the gas', async () => {
    expect(
      await amountErrorOf({}, { etherBalance: GAS_COST - 1n }),
    ).toBeDefined();
    expect(
      await amountErrorOf({}, { etherBalance: undefined }),
    ).toBeUndefined();
  });

  it('blocks while the position is not read', async () => {
    expect(
      (await resolve({}, { buckets: undefined })).errors.amount,
    ).toBeDefined();
  });

  it('blocks a token the market does not take and a missing wallet', async () => {
    expect((await resolve({ token: 'USDC' })).errors.amount).toBeDefined();
    expect((await resolve({}, null)).errors.amount).toBeDefined();
  });
});
