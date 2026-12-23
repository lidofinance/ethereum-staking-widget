import {
  getCollateralDepositBlock,
  loanToCollateral,
  minActivationBindsWithdrawal,
  projectedLtvWad,
  splitExitOverLiquidity,
  type CollateralDepositArgs,
} from '../collateral';
import { ORACLE_PRICE_SCALE, WAD } from '../units';

// one collateral token is worth two loan tokens
const PRICE = 2n * ORACLE_PRICE_SCALE;
const market = { lltv: (WAD * 9n) / 10n, liquidationBuffer: WAD / 100n };

describe('loanToCollateral', () => {
  it('prices a loan amount in collateral and rounds down', () => {
    expect(loanToCollateral(10n, PRICE)).toBe(5n);
    expect(loanToCollateral(11n, PRICE)).toBe(5n);
  });

  it('is zero without a price', () => {
    expect(loanToCollateral(10n, 0n)).toBe(0n);
  });
});

describe('projectedLtvWad', () => {
  it('counts the whole collateral at the oracle price', () => {
    expect(projectedLtvWad(50n, 50n, PRICE)).toBe(WAD / 2n);
  });

  it('rounds up and has no figure for a negative collateral', () => {
    expect(projectedLtvWad(1n, 3n, ORACLE_PRICE_SCALE)).toBe(WAD / 3n + 1n);
    expect(projectedLtvWad(50n, -1n, PRICE)).toBeUndefined();
  });

  it('is zero without debt and unknown without collateral value', () => {
    expect(projectedLtvWad(0n, 0n, PRICE)).toBe(0n);
    expect(projectedLtvWad(50n, 0n, PRICE)).toBeUndefined();
    expect(projectedLtvWad(50n, 50n, 0n)).toBeUndefined();
  });
});

describe('splitExitOverLiquidity', () => {
  it('pays in loan tokens while the liquidity covers the exit', () => {
    expect(splitExitOverLiquidity(30n, 30n, PRICE)).toEqual({
      loanAssets: 30n,
      collateral: 0n,
    });
  });

  it('has no collateral part under the liquidity or without a price', () => {
    expect(splitExitOverLiquidity(10n, 30n, PRICE).collateral).toBe(0n);
    expect(splitExitOverLiquidity(50n, 30n, 0n)).toEqual({
      loanAssets: 30n,
      collateral: 0n,
    });
  });

  it('pays the part over the liquidity in collateral', () => {
    expect(splitExitOverLiquidity(50n, 30n, PRICE)).toEqual({
      loanAssets: 30n,
      collateral: 10n,
    });
  });
});

describe('minActivationBindsWithdrawal', () => {
  // debt 89 at the planning LLTV of 0.89 locks 100 in value: 50 collateral
  it('is true only when the threshold is above the collateral the debt locks', () => {
    expect(minActivationBindsWithdrawal(89n, market, PRICE, 51n)).toBe(true);
    expect(minActivationBindsWithdrawal(89n, market, PRICE, 50n)).toBe(false);
  });

  it('is false without debt and without a price', () => {
    expect(minActivationBindsWithdrawal(0n, market, PRICE, 51n)).toBe(false);
    expect(minActivationBindsWithdrawal(89n, market, undefined, 51n)).toBe(
      false,
    );
  });
});

describe('getCollateralDepositBlock', () => {
  const deposit: CollateralDepositArgs = {
    assets: 10n,
    dust: 0n,
    activeAndActivating: 0n,
    minDeposit: 5n,
    minActivation: 10n,
    hasInstantActivation: false,
  };

  it('accepts a first deposit at the activation threshold', () => {
    expect(getCollateralDepositBlock(deposit)).toBeUndefined();
  });

  it('accepts the minimum deposit itself', () => {
    expect(
      getCollateralDepositBlock({ ...deposit, assets: 5n, minActivation: 5n }),
    ).toBeUndefined();
  });

  it('refuses an amount under the minimum deposit', () => {
    expect(getCollateralDepositBlock({ ...deposit, assets: 4n })).toBe(
      'belowMinDeposit',
    );
  });

  it('refuses a first deposit under the activation threshold', () => {
    expect(getCollateralDepositBlock({ ...deposit, assets: 9n })).toBe(
      'belowMinActivation',
    );
  });

  it('counts the dust towards the threshold', () => {
    const withDust = { ...deposit, dust: 3n, activeAndActivating: 20n };

    expect(
      getCollateralDepositBlock({ ...withDust, assets: 7n }),
    ).toBeUndefined();
    expect(getCollateralDepositBlock({ ...withDust, assets: 6n })).toBe(
      'belowMinActivation',
    );
  });

  it('accepts a small top-up of a position without dust', () => {
    expect(
      getCollateralDepositBlock({
        ...deposit,
        assets: 6n,
        activeAndActivating: 20n,
      }),
    ).toBeUndefined();
  });

  it('accepts any amount from an account with instant activation', () => {
    expect(
      getCollateralDepositBlock({
        ...deposit,
        assets: 1n,
        hasInstantActivation: true,
      }),
    ).toBeUndefined();
  });
});
