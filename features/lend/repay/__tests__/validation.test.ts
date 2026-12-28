import { generalErrorTexts } from 'shared/error-texts';

import { STETH_RATE_SCALE } from 'modules/lend';

import { LEND_MARKET_FROZEN } from '../../consts';
import { STETH_DATA_UNAVAILABLE } from '../../manage-collateral/collateral-tokens';
import {
  BELOW_MIN_WITHDRAWAL,
  EXCEEDS_AVAILABLE,
} from '../../manage-collateral/withdraw/withdraw-rules';
import { REPAY_DEBT_FIRST } from '../repay-collateral';
import { EXCEEDS_DEBT } from '../repay-rules';
import { lendRepayFormResolver } from '../validation';

import type { LendRepayFormData, LendRepayFormValues } from '../types';

vi.mock('@lidofinance/lido-app-ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@lidofinance/lido-app-ui')>()),
  toast: vi.fn(),
}));

const ETHER = 10n ** 18n;
const GAS_COST = ETHER / 100n;

const limit = { min: 0n, max: 8n * ETHER, clearsInactive: false };
// 1 wstETH = 1.25 stETH
const stEthRate = {
  wstEthPerStEth: (STETH_RATE_SCALE * 4n) / 5n,
  stEthPerWstEth: (STETH_RATE_SCALE * 5n) / 4n,
};
const collateral = {
  tokens: { collateral: 'wstETH', stEth: 'stETH' },
  // the debt holds collateral: nothing leaves while five or more are owed
  getWithdrawLimit: (debt: bigint) =>
    debt >= 5n * ETHER ? { ...limit, max: 0n } : limit,
  stEthRate,
  isFrozen: false,
};

const formData: LendRepayFormData = {
  tokens: ['ETH', 'WETH'],
  debt: 5n * ETHER,
  loanTokenBalance: 100n * ETHER,
  etherBalance: 100n * ETHER,
  getGasCost: () => GAS_COST,
  getWithdrawGasCost: () => GAS_COST,
  isSmartAccount: false,
  readCollateral: async () => collateral,
};

const resolve = (
  values: Partial<LendRepayFormValues>,
  data: Partial<LendRepayFormData> | null = {},
) =>
  lendRepayFormResolver(
    {
      amount: 2n * ETHER,
      token: 'WETH',
      chosenWholeDebt: null,
      collateralAmount: null,
      collateralToken: 'wstETH',
      ...values,
    },
    { readData: data && (async () => ({ ...formData, ...data })) },
    { fields: {}, shouldUseNativeValidation: false },
  );

const amountErrorOf = async (...args: Parameters<typeof resolve>) =>
  (await resolve(...args)).errors.amount?.message;
const collateralErrorOf = async (...args: Parameters<typeof resolve>) =>
  (await resolve(...args)).errors.collateralAmount?.message;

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

  it('asks for an amount when neither is entered', async () => {
    expect(await amountErrorOf({ amount: null })).toBe(
      generalErrorTexts.form.amountRequired(),
    );
  });
});

describe('lendRepayFormResolver: the collateral withdrawal', () => {
  // the debt as the page writes it: a little under the exact one
  const whole = {
    amount: 5n * ETHER - 1000n,
    chosenWholeDebt: 5n * ETHER - 1000n,
  };

  it('takes a withdrawal the debt left by the repay allows', async () => {
    const result = await resolve({
      amount: ETHER,
      collateralAmount: 3n * ETHER,
    });

    expect(result.errors).toEqual({});
  });

  it('takes a withdrawal alone, without a repay', async () => {
    const result = await resolve(
      { amount: null, collateralAmount: 3n * ETHER },
      { debt: ETHER },
    );

    expect(result.errors).toEqual({});
  });

  it('asks to repay first while the debt holds all of the collateral', async () => {
    expect(
      await collateralErrorOf({ amount: null, collateralAmount: ETHER }),
    ).toBe(REPAY_DEBT_FIRST);
  });

  it('frees the collateral by repaying the whole debt', async () => {
    const result = await resolve({ ...whole, collateralAmount: 8n * ETHER });

    expect(result.errors).toEqual({});
  });

  it('refuses a withdrawal over the limit of the debt that is left', async () => {
    expect(
      await collateralErrorOf({ amount: ETHER, collateralAmount: 9n * ETHER }),
    ).toBe(EXCEEDS_AVAILABLE);
  });

  it('refuses a withdrawal under the minimum', async () => {
    expect(
      await collateralErrorOf(
        { amount: ETHER, collateralAmount: ETHER },
        {
          readCollateral: async () => ({
            ...collateral,
            getWithdrawLimit: () => ({ ...limit, min: 2n * ETHER }),
          }),
        },
      ),
    ).toBe(BELOW_MIN_WITHDRAWAL);
  });

  it('holds the collateral of a frozen market only while debt is left', async () => {
    const frozen = {
      readCollateral: async () => ({ ...collateral, isFrozen: true }),
    };

    expect(
      await collateralErrorOf(
        { amount: ETHER, collateralAmount: ETHER },
        frozen,
      ),
    ).toBe(LEND_MARKET_FROZEN);
    expect(
      (await resolve({ ...whole, collateralAmount: ETHER }, frozen)).errors,
    ).toEqual({});
  });

  it('cannot check stETH without its rate', async () => {
    expect(
      await collateralErrorOf(
        { amount: ETHER, collateralAmount: ETHER, collateralToken: 'stETH' },
        {
          readCollateral: async () => ({ ...collateral, stEthRate: undefined }),
        },
      ),
    ).toBe(STETH_DATA_UNAVAILABLE);
  });

  it('takes stETH within what the limit unwraps to', async () => {
    // 8 wstETH unwrap to 10 stETH less the room of the unwrap
    expect(
      await collateralErrorOf({
        amount: ETHER,
        collateralAmount: 10n * ETHER - 10n,
        collateralToken: 'stETH',
      }),
    ).toBeUndefined();
    expect(
      await collateralErrorOf({
        amount: ETHER,
        collateralAmount: 10n * ETHER,
        collateralToken: 'stETH',
      }),
    ).toBe(EXCEEDS_AVAILABLE);
  });

  it('reports the repay first when both amounts are wrong', async () => {
    const result = await resolve({
      amount: 6n * ETHER,
      collateralAmount: 9n * ETHER,
    });

    expect(result.errors.amount?.message).toBe(EXCEEDS_DEBT);
  });

  it('needs ETH for the gas of a withdrawal alone', async () => {
    expect(
      await collateralErrorOf(
        { amount: null, collateralAmount: ETHER },
        { debt: ETHER, etherBalance: 0n },
      ),
    ).toBe(generalErrorTexts.form.insufficientGas(GAS_COST));
  });

  it('blocks a withdrawal where the form has no collateral field', async () => {
    expect(
      await collateralErrorOf(
        { amount: ETHER, collateralAmount: ETHER },
        { readCollateral: undefined },
      ),
    ).toBe(generalErrorTexts.form.networkDataUnavailable());
  });

  it('reports the limit before the gas of a withdrawal alone', async () => {
    expect(
      await collateralErrorOf(
        { amount: null, collateralAmount: 9n * ETHER },
        { debt: ETHER, etherBalance: 0n },
      ),
    ).toBe(EXCEEDS_AVAILABLE);
  });

  it('checks a repay alone without the collateral data', async () => {
    const result = await resolve(
      {},
      {
        readCollateral: async () => {
          throw new Error('not read');
        },
      },
    );

    expect(result.errors).toEqual({});
  });

  it('blocks a withdrawal when its data is not read', async () => {
    expect(
      await collateralErrorOf(
        { amount: ETHER, collateralAmount: ETHER },
        {
          readCollateral: async () => {
            throw new Error('not read');
          },
        },
      ),
    ).toBe(generalErrorTexts.form.networkDataUnavailable());
  });

  it('reports missing data on the collateral amount of a withdrawal alone', async () => {
    const values = { amount: null, collateralAmount: ETHER };

    expect(await collateralErrorOf(values, { debt: undefined })).toBe(
      generalErrorTexts.form.networkDataUnavailable(),
    );
    expect(await amountErrorOf(values, { debt: undefined })).toBeUndefined();
  });

  it('blocks a token the market does not hold', async () => {
    expect(
      await collateralErrorOf({
        amount: ETHER,
        collateralAmount: ETHER,
        collateralToken: 'USDC',
      }),
    ).toBe(generalErrorTexts.form.networkDataUnavailable());
  });
});
