import { cutAmount, roundAmountUp } from '../round-amount';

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

describe('cutAmount', () => {
  it('drops what is under the shown digits', () => {
    expect(cutAmount(74_048_412_345_678_901_234n, 18, 4)).toBe(
      74_048_400_000_000_000_000n,
    );
    expect(cutAmount(1_048_024_682n, 6, 4)).toBe(1_048_024_600n);
    expect(cutAmount(99n, 18, 4)).toBe(0n);
  });

  it('keeps the amount of a token with no more decimals than digits', () => {
    expect(cutAmount(1_234n, 2, 4)).toBe(1_234n);
    expect(cutAmount(12_345n, 4, 4)).toBe(12_345n);
  });
});
