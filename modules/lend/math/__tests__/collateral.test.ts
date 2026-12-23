import {
  borrowCapacity,
  collateralValueInLoan,
  collateralWithdrawLimit,
  getHealthLevel,
  healthFactorHundredths,
  isActivatingMatured,
  liquidationIncentiveFactor,
  ltvWad,
  maxBorrow,
  minCollateralForDebt,
  remainingBorrow,
  safeLltv,
} from '../collateral';
import { ORACLE_PRICE_SCALE as price, WAD } from '../units';

const market = { lltv: (WAD * 98n) / 100n };
const position = { active: 100n, activating: 15n, dust: 5n, debt: 48n };

describe('borrower limits', () => {
  it('accounts for token units in the price and subtracts exact debt from the target', () => {
    const value = collateralValueInLoan(WAD, 10n ** 24n);
    expect(value).toBe(1_000_000n);
    expect(maxBorrow(value, market.lltv)).toBe(980_000n);
    expect(borrowCapacity(WAD, value, WAD + 1n)).toBe(0n);
    expect(borrowCapacity(WAD, value, WAD)).toBe(value);
    expect(safeLltv({ ...market, liquidationBuffer: WAD })).toBe(0n);
    expect(
      [969999n, 970000n, 970001n].map((debt) =>
        remainingBorrow(value, safeLltv(market), debt),
      ),
    ).toEqual([1n, 0n, 0n]);
  });

  it('inverts both Solidity floors up to a single base unit', () => {
    for (const p of [10n ** 24n, price, (price * 7n) / 11n, price * 2n]) {
      let last = 0n;
      for (const debt of [1n, 2n, 3n, 10n ** 18n + 19n]) {
        const min = minCollateralForDebt(debt, market.lltv, p);
        if (min === undefined) throw new Error('Expected a valid limit');
        expect(min).toBeGreaterThanOrEqual(last);
        expect(
          maxBorrow(collateralValueInLoan(min, p), market.lltv),
        ).toBeGreaterThanOrEqual(debt);
        expect(
          maxBorrow(collateralValueInLoan(min - 1n, p), market.lltv),
        ).toBeLessThan(debt);
        last = min;
      }
    }
  });

  it('separates undefined ratios and zero, rounding towards risk', () => {
    expect(ltvWad(0n, 0n)).toBe(0n);
    expect(ltvWad(1n, 0n)).toBeUndefined();
    expect(ltvWad(1n, 3n)).toBe(333333333333333334n);
    expect(healthFactorHundredths(1n, WAD, 0n)).toBeUndefined();
    expect(healthFactorHundredths(999n, WAD, 1000n)).toBe(99n);
    expect(liquidationIncentiveFactor(0n)).toBe(1150000000000000000n);
    expect(liquidationIncentiveFactor((WAD * 80n) / 100n)).toBe(
      1063829787234042553n,
    );
  });

  it('respects lock status, minimum activation and full clearance of inactive collateral', () => {
    expect(
      collateralWithdrawLimit(position, market, price, 0n, 'unlocked'),
    ).toEqual({ min: 20n, max: 70n, clearsInactive: true });
    expect(
      collateralWithdrawLimit(position, market, price, 0n, 'locked'),
    ).toEqual({ min: 0n, max: 50n, clearsInactive: false });
    expect(collateralWithdrawLimit(position, market, price)).toEqual({
      min: 20n,
      max: 50n,
      clearsInactive: false,
    });
    expect(collateralWithdrawLimit(position, market, price, 90n).max).toBe(0n);
    expect(
      collateralWithdrawLimit(position, market, price, 90n, 'unlocked').max,
    ).toBe(30n);
    expect(
      collateralWithdrawLimit(position, market, price, 101n, 'unlocked').max,
    ).toBe(0n);
    expect(
      collateralWithdrawLimit(
        { ...position, debt: 98n },
        market,
        price,
        0n,
        'unlocked',
      ).max,
    ).toBe(20n);
    expect(
      collateralWithdrawLimit(
        { ...position, debt: 99n },
        market,
        price,
        0n,
        'unlocked',
      ).max,
    ).toBe(0n);
  });

  it('permits a debt-free exit without a price', () => {
    expect(collateralWithdrawLimit(position, market, undefined).max).toBe(0n);
    expect(
      collateralWithdrawLimit(
        { ...position, debt: 0n },
        market,
        undefined,
        101n,
        'unlocked',
      ).max,
    ).toBe(120n);
  });

  it('matures a lot after the quorum or the conservative delay', () => {
    const context = {
      timestamp: 10n,
      quorumFrontier: 9n,
      maxGuardiansQuorumDelay: 3n,
      isFrozen: false,
    };
    expect(isActivatingMatured(context, 10n)).toBe(false);
    expect(isActivatingMatured({ ...context, quorumFrontier: 10n }, 10n)).toBe(
      true,
    );
    expect(isActivatingMatured({ ...context, timestamp: 13n }, 10n)).toBe(true);
    expect(
      isActivatingMatured({ ...context, timestamp: 13n, isFrozen: true }, 10n),
    ).toBe(false);
  });
});

describe('getHealthLevel', () => {
  const lltv = (WAD * 80n) / 100n;

  it('is safe without debt and unknown without a value', () => {
    expect(getHealthLevel(0n, undefined, lltv)).toBe('safe');
    expect(getHealthLevel(undefined, 100n, lltv)).toBeUndefined();
    expect(getHealthLevel(1n, undefined, lltv)).toBeUndefined();
  });

  it('is safe under half of the liquidation LTV and risky from four fifths', () => {
    // the liquidation debt of 1000 at 80% is 800
    expect(getHealthLevel(399n, 1000n, lltv)).toBe('safe');
    expect(getHealthLevel(400n, 1000n, lltv)).toBe('moderate');
    expect(getHealthLevel(639n, 1000n, lltv)).toBe('moderate');
    expect(getHealthLevel(640n, 1000n, lltv)).toBe('risky');
  });
});
