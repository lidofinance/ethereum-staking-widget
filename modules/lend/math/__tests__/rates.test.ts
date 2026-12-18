import { maxUint256 } from 'viem';
import { describe, expect, it } from 'vitest';

import {
  WAD,
  accruedInterest,
  debtAssetsUp,
  supplyRatePerSecond,
  ratePerSecondToApy,
  supplyCapHeadroom,
  lendableRoom,
  stEthToWstEth,
  wstEthToStEth,
  stEthDepositInWstEth,
  stEthDepositFor,
  stEthWithdrawInWstEth,
  stEthWithdrawnFrom,
} from '..';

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

describe('stETH legs', () => {
  const rate = {
    wstEthPerStEth: 823_045_267_489_711_934_156_378_600n,
    stEthPerWstEth: 1_215_000_000_000_000_000_000_000_000n,
  };
  it('floors both token conversions', () => {
    expect(stEthToWstEth(WAD, rate)).toBe(823045267489711934n);
    expect(wstEthToStEth(WAD, rate)).toBe(1215000000000000000n);
  });

  it('finds the smallest input that covers transfer slack on either leg', () => {
    for (const target of [1n, 2n, 11n, WAD + 13n]) {
      const deposit = stEthDepositFor(target, rate);
      const withdrawal = stEthWithdrawInWstEth(target, rate);
      expect(stEthDepositInWstEth(deposit, rate)).toBeGreaterThanOrEqual(
        target,
      );
      expect(stEthDepositInWstEth(deposit - 1n, rate)).toBeLessThan(target);
      expect(stEthWithdrawnFrom(withdrawal, rate)).toBeGreaterThanOrEqual(
        target,
      );
      expect(stEthWithdrawnFrom(withdrawal - 1n, rate)).toBeLessThan(target);
    }
  });
});
