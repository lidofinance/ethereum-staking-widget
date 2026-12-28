import { getAdaptiveCurve, getLinearKinkCurve, sampleRateCurve } from '../irm';
import { ratePerSecondToApy, supplyRatePerSecond } from '../rates';
import { WAD } from '../units';

const ADAPTIVE_PARAMS = {
  targetUtilization: (9n * WAD) / 10n,
  adjustmentSpeed: (50n * WAD) / 31_536_000n,
  minRateAtTarget: 0n,
  initialRateAtTarget: 1_268_391_679n,
  maxRateAtTarget: 10_000_000_000n,
  curveSteepness: 4n * WAD,
  maxBorrowRate: 0n,
};

describe('getLinearKinkCurve', () => {
  const baseRate = 1_000_000_000n;
  const optimalUtilization = (805n * WAD) / 1000n;
  const curve = getLinearKinkCurve({
    optimalUtilization,
    baseRate,
    slope1: baseRate * 2n,
    slope2: baseRate * 8n,
  });

  it('grows by the first slope up to the kink and by the second one after it', () => {
    expect(curve.getBorrowRate(0n)).toBe(baseRate);
    expect(curve.getBorrowRate(optimalUtilization / 2n)).toBe(2n * baseRate);
    expect(curve.getBorrowRate(optimalUtilization)).toBe(3n * baseRate);
    expect(curve.getBorrowRate((optimalUtilization + WAD) / 2n)).toBe(
      7n * baseRate,
    );
    expect(curve.getBorrowRate(WAD)).toBe(11n * baseRate);
    expect(curve.maxBorrowRate).toBe(0n);
  });

  it('rejects a kink at the edge of the range', () => {
    const params = { baseRate, slope1: baseRate, slope2: baseRate };
    expect(() =>
      getLinearKinkCurve({ ...params, optimalUtilization: 0n }),
    ).toThrow('Invalid');
    expect(() =>
      getLinearKinkCurve({ ...params, optimalUtilization: WAD }),
    ).toThrow('Invalid');
  });
});

describe('getAdaptiveCurve', () => {
  it('averages the rate at target over the elapsed time', () => {
    const curve = getAdaptiveCurve(
      ADAPTIVE_PARAMS,
      ADAPTIVE_PARAMS.initialRateAtTarget,
      0n,
      3_600n,
    );
    expect(curve.getBorrowRate(ADAPTIVE_PARAMS.targetUtilization)).toBe(
      1_264_779_587n,
    );
  });

  it('starts from the initial rate while the market has no stored one', () => {
    const curve = getAdaptiveCurve(ADAPTIVE_PARAMS, 0n, 0n, 3_600n);
    expect(curve.getBorrowRate(ADAPTIVE_PARAMS.targetUtilization)).toBe(
      ADAPTIVE_PARAMS.initialRateAtTarget,
    );
  });

  it('stops at the borrow rate cap', () => {
    const maxBorrowRate = 2_000_000_000n;
    const curve = getAdaptiveCurve(
      { ...ADAPTIVE_PARAMS, maxBorrowRate },
      ADAPTIVE_PARAMS.initialRateAtTarget,
      ADAPTIVE_PARAMS.targetUtilization,
      0n,
    );
    expect(curve.getBorrowRate(WAD)).toBe(maxBorrowRate);
    expect(curve.getBorrowRate(ADAPTIVE_PARAMS.targetUtilization)).toBe(
      ADAPTIVE_PARAMS.initialRateAtTarget,
    );
  });

  it('rejects parameters the contract cannot hold', () => {
    expect(() =>
      getAdaptiveCurve(
        { ...ADAPTIVE_PARAMS, targetUtilization: WAD },
        1n,
        0n,
        0n,
      ),
    ).toThrow('Invalid');
    expect(() =>
      getAdaptiveCurve({ ...ADAPTIVE_PARAMS, curveSteepness: 1n }, 1n, 0n, 0n),
    ).toThrow('Invalid');
  });
});

describe('sampleRateCurve', () => {
  const baseRate = 1_000_000_000n;
  const optimalUtilization = (805n * WAD) / 1000n;
  const linearCurve = getLinearKinkCurve({
    optimalUtilization,
    baseRate,
    slope1: baseRate * 2n,
    slope2: baseRate * 8n,
  });
  const currentUtilization = optimalUtilization / 2n;
  const marketRates = {
    borrowRatePerSecond: 2n * baseRate,
    supplyApy: 1.5,
  };

  it('has a point per percent plus the current point and the target', () => {
    const sample = sampleRateCurve(
      linearCurve,
      currentUtilization,
      0n,
      marketRates,
    );
    expect(sample.points).toHaveLength(103);
    expect(sample.points).toContainEqual(sample.current);
    expect(sample.points).toContainEqual(sample.target);
    expect(sample.points[0].utilizationPercent).toBe(0);
    expect(sample.points.at(-1)?.utilizationPercent).toBe(100);
    expect(sample.capApy).toBeUndefined();
  });

  it('keeps the supply APY the market reports at the current point', () => {
    const { current } = sampleRateCurve(
      linearCurve,
      currentUtilization,
      0n,
      marketRates,
    );
    expect(current.supplyApy).toBe(marketRates.supplyApy);
    expect(current.borrowApy).toBe(ratePerSecondToApy(2n * baseRate));
  });

  it('takes the fee off the supply side of the other points', () => {
    const feeWad = WAD / 10n;
    const { target } = sampleRateCurve(
      linearCurve,
      currentUtilization,
      feeWad,
      marketRates,
    );
    expect(target.supplyApy).toBe(
      ratePerSecondToApy(
        supplyRatePerSecond(3n * baseRate, WAD, optimalUtilization, feeWad),
      ),
    );
  });

  it('adds the point where the cap starts to bind', () => {
    const maxBorrowRate = 2_000_000_000n;
    const cappedCurve = getAdaptiveCurve(
      { ...ADAPTIVE_PARAMS, maxBorrowRate },
      ADAPTIVE_PARAMS.initialRateAtTarget,
      ADAPTIVE_PARAMS.targetUtilization,
      0n,
    );
    const sample = sampleRateCurve(
      cappedCurve,
      ADAPTIVE_PARAMS.targetUtilization,
      0n,
      {
        borrowRatePerSecond: ADAPTIVE_PARAMS.initialRateAtTarget,
        supplyApy: 1,
      },
    );
    const capApy = ratePerSecondToApy(maxBorrowRate);
    expect(sample.capApy).toBe(capApy);
    const firstCappedPoint = sample.points.find(
      (point) => point.borrowApy === capApy,
    );
    expect(firstCappedPoint?.utilizationPercent).toBeGreaterThan(90);
    expect(firstCappedPoint?.utilizationPercent).toBeLessThan(100);
  });

  it('refuses a curve that disagrees with the market rate', () => {
    expect(() =>
      sampleRateCurve(linearCurve, currentUtilization, 0n, {
        ...marketRates,
        borrowRatePerSecond: 2n * baseRate + 1n,
      }),
    ).toThrow('does not match');
    expect(() =>
      sampleRateCurve(linearCurve, currentUtilization, 0n, {
        ...marketRates,
        supplyApy: undefined,
      }),
    ).toThrow('does not match');
  });
});
