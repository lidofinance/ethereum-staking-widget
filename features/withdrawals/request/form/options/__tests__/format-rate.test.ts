import { formatRate } from '../format-rate';

describe('formatRate', () => {
  it('floors a real quote rate to 4 decimals', () => {
    expect(formatRate(999735575791234810n)).toBe('0.9997');
  });

  it('never rounds up', () => {
    expect(formatRate(999999999999999999n)).toBe('0.9999');
    expect(formatRate(10n ** 18n - 1n)).toBe('0.9999');
  });

  it('pads the fraction with zeros', () => {
    expect(formatRate(10n ** 18n)).toBe('1.0000');
    expect(formatRate(1_000_500_000_000_000_000n)).toBe('1.0005');
    expect(formatRate(1_050_000_000_000_000_000n)).toBe('1.0500');
  });

  it('formats values above 1', () => {
    expect(formatRate(12_345_678_901_234_567_890n)).toBe('12.3456');
  });

  it('formats zero', () => {
    expect(formatRate(0n)).toBe('0.0000');
  });

  it('formats a rate below the display precision as zero', () => {
    expect(formatRate(99_999_999_999_999n)).toBe('0.0000');
  });
});
