import { maxUint256 } from 'viem';

import {
  accruedInterest,
  aprToApy,
  debtAssetsUp,
  getApySpread,
  lendableRoom,
  ratePerSecondToApy,
  supplyCapHeadroom,
  supplyRatePerSecond,
} from '../rates';
import { WAD } from '../units';

describe('interest and shares', () => {
  it('includes virtual units and rounds debt up', () => {
    expect(debtAssetsUp(0n, 100n, 100n)).toBe(0n);
    expect(debtAssetsUp(1n, 100n, 100n)).toBe(1n);
    expect(debtAssetsUp(1_000_000n, 100n, 1_000_000n)).toBe(51n);
    expect(accruedInterest(WAD, 10n ** 15n, 10n)).toBe(10050166666666666n);
    expect(accruedInterest(WAD, 10n ** 15n, 0n)).toBe(0n);
  });

  it('applies utilization and fees before compounding a per-second rate', () => {
    const supply = supplyRatePerSecond(2_000_000_000n, 100n, 50n, WAD / 10n);
    expect(supply).toBe(900_000_000n);
    expect(ratePerSecondToApy(supply)).toBeCloseTo(2.8789, 3);
    expect(ratePerSecondToApy(maxUint256)).toBeUndefined();
    expect(supplyRatePerSecond(2n, 0n, 0n, 0n)).toBe(0n);
  });

  it('reserves projected accrual under a finite cap', () => {
    const room = supplyCapHeadroom(WAD, 10n ** 12n);
    expect(room).toBeGreaterThan(accruedInterest(WAD, 10n ** 12n, 900n));
    expect(
      [room - 1n, room, room + 1n, maxUint256].map((cap) =>
        lendableRoom(cap, room),
      ),
    ).toEqual([0n, 0n, 1n, maxUint256]);
    expect(supplyCapHeadroom(0n, 1n)).toBe(0n);
  });
});

describe('collateral yield against the borrow cost', () => {
  it('compounds a simple APR daily', () => {
    expect(aprToApy(0)).toBe(0);
    expect(aprToApy(3)).toBeCloseTo(3.0453, 3);
    expect(aprToApy(undefined)).toBeUndefined();
    expect(aprToApy(Number.NaN)).toBeUndefined();
  });

  it('spreads the borrow cost over the collateral by LTV', () => {
    expect(getApySpread(3, 2, WAD)).toBe(1);
    expect(getApySpread(3, 2, WAD / 2n)).toBe(2);
    expect(getApySpread(3, undefined, 0n)).toBe(3);
  });

  it('has no spread without the yield, the LTV or the borrow rate', () => {
    expect(getApySpread(undefined, 2, WAD)).toBeUndefined();
    expect(getApySpread(3, 2, undefined)).toBeUndefined();
    expect(getApySpread(3, undefined, WAD)).toBeUndefined();
  });
});
