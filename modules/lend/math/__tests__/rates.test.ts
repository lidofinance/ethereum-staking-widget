import { maxUint256 } from 'viem';

import {
  accruedInterest,
  debtAssetsUp,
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
