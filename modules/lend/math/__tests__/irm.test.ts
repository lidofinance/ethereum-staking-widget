import { describe, expect, it } from 'vitest';

import { adaptiveCurve, linearKinkCurve, sampleCurve } from '../irm';
import { ratePerSecondToApy, supplyRatePerSecond } from '../rates';
import { WAD } from '../units';

describe('IRM calculations', () => {
  it('uses WAD per second on both sides of a linear kink and no cap', () => {
    const rate = 1_000_000_000n;
    const target = (805n * WAD) / 1000n;
    const curve = linearKinkCurve([target, rate, rate * 2n, rate * 8n]);
    expect(curve.borrow(0n)).toBe(rate);
    expect(curve.borrow(target / 2n)).toBe(2n * rate);
    expect(curve.borrow(target)).toBe(3n * rate);
    expect(curve.borrow((target + WAD) / 2n)).toBe(7n * rate);
    expect(curve.borrow(WAD)).toBe(11n * rate);
    const result = sampleCurve(curve, target / 2n, 0n, {
      borrowRatePerSecond: 2n * rate,
      supplyApy: ratePerSecondToApy((rate * target) / WAD),
    });
    expect(result.points).toContainEqual(result.current);
    expect(result.points).toContainEqual(result.target);
    expect(result.capApy).toBeUndefined();
    expect(result.cap).toBeUndefined();
    expect(() => linearKinkCurve([0n, rate, rate, rate])).toThrow('Invalid');
  });

  it('uses the exact market amounts at the current point even when utilization truncates', () => {
    const rate = 2_816_528_232n;
    const curve = linearKinkCurve([WAD / 2n, rate, 0n, 0n]);
    const supplyApy = ratePerSecondToApy(
      supplyRatePerSecond(rate, 3n * WAD, WAD, 0n),
    );
    const result = sampleCurve(curve, WAD / 3n, 0n, {
      borrowRatePerSecond: rate,
      supplyApy,
    });
    expect(result.current.supplyApy.toFixed(2)).toBe('3.01');
    expect(result.points).toContainEqual(result.current);
  });

  it('averages the adaptive rate over elapsed time with signed truncation', () => {
    const params = {
      targetUtilization: (9n * WAD) / 10n,
      adjustmentSpeed: (50n * WAD) / 31_536_000n,
      minRateAtTarget: 0n,
      initialRateAtTarget: 1_268_391_679n,
      maxRateAtTarget: 10_000_000_000n,
      curveSteepness: 4n * WAD,
      maxBorrowRate: 0n,
    };
    const curve = adaptiveCurve(params, params.initialRateAtTarget, 0n, 3_600n);
    expect(curve.borrow(params.targetUtilization)).toBe(1_264_779_587n);
    expect(
      adaptiveCurve(params, 0n, 0n, 3_600n).borrow(params.targetUtilization),
    ).toBe(params.initialRateAtTarget);
  });
});
