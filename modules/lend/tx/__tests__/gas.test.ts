import { padLendGasEstimate } from '../gas';

describe('padLendGasEstimate', () => {
  it('adds five percent and the accrual, then rounds up to the thousand', () => {
    // 200_000 * 1.05 + 120_000 = 330_000
    expect(padLendGasEstimate(200_000n)).toBe(330_999n);
    expect(padLendGasEstimate(0n)).toBe(120_999n);
  });

  it('is never below the estimate', () => {
    for (const estimate of [1n, 21_000n, 399_999n, 5_000_000n]) {
      expect(padLendGasEstimate(estimate)).toBeGreaterThan(estimate);
    }
  });
});
