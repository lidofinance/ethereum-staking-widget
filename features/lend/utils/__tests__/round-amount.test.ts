import { roundAmountUp } from '../round-amount';

describe('roundAmountUp', () => {
  it('rounds up to the shown digits', () => {
    // 12.345678901 → 12.3457
    expect(roundAmountUp(12_345_678_901_000_000_013n, 18, 4)).toBe(
      12_345_700_000_000_000_000n,
    );
    expect(roundAmountUp(1n, 18, 4)).toBe(100_000_000_000_000n);
  });

  it('keeps an amount that already fits', () => {
    expect(roundAmountUp(12_345_600_000_000_000_000n, 18, 4)).toBe(
      12_345_600_000_000_000_000n,
    );
    expect(roundAmountUp(0n, 18, 4)).toBe(0n);
  });

  it('keeps the amount of a token with fewer decimals than digits', () => {
    expect(roundAmountUp(1_234_567n, 6, 6)).toBe(1_234_567n);
    expect(roundAmountUp(1_234_567n, 6, 8)).toBe(1_234_567n);
  });
});
