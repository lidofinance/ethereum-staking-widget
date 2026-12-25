import { padLendGasEstimate, padLendSettlementGasEstimate } from '../gas';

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

describe('padLendSettlementGasEstimate', () => {
  it('adds a half and the accrual, then rounds up to the thousand', () => {
    // 1_400_000 * 1.5 + 120_000 = 2_220_000
    expect(padLendSettlementGasEstimate(1_400_000n)).toBe(2_220_999n);
  });

  it('stays under the gas cap of a transaction', () => {
    expect(padLendSettlementGasEstimate(12_000_000n)).toBe(16_777_216n);
  });

  it('is never below the estimate', () => {
    for (const estimate of [1n, 1_400_000n, 12_000_000n, 16_777_216n]) {
      expect(padLendSettlementGasEstimate(estimate)).toBeGreaterThanOrEqual(
        estimate,
      );
    }
    expect(padLendSettlementGasEstimate(17_000_000n)).toBe(17_000_000n);
  });
});
