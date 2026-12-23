import { WAD } from 'modules/lend';

import {
  LEND_DATA_UNAVAILABLE,
  formatHealthFactor,
  formatRatePercent,
  formatWadPercent,
} from '../format';

it('shows a dash for a value that is not read', () => {
  expect(LEND_DATA_UNAVAILABLE).toBe('—');
});

describe('formatRatePercent', () => {
  it('keeps two digits and drops them when they are zeros', () => {
    expect(formatRatePercent(1.561)).toBe('1.56%');
    expect(formatRatePercent(2)).toBe('2%');
    expect(formatRatePercent(0)).toBe('0%');
    expect(formatRatePercent(-0.426)).toBe('-0.43%');
  });

  it('does not show a live rate below the last digit as zero', () => {
    expect(formatRatePercent(0.009)).toBe('<0.01%');
    expect(formatRatePercent(-0.001)).toBe('>-0.01%');
    expect(formatRatePercent(0.01)).toBe('0.01%');
  });

  it('has no value for a rate that is not read', () => {
    expect(formatRatePercent(undefined)).toBe(LEND_DATA_UNAVAILABLE);
    expect(formatRatePercent(Number.NaN)).toBe(LEND_DATA_UNAVAILABLE);
  });
});

describe('formatWadPercent', () => {
  it('floors a WAD ratio to two digits', () => {
    expect(formatWadPercent((98n * WAD) / 100n)).toBe('98%');
    expect(formatWadPercent((965n * WAD) / 1000n)).toBe('96.50%');
    expect(formatWadPercent(15_999_999_999_999_999n)).toBe('1.59%');
    expect(formatWadPercent(undefined)).toBe(LEND_DATA_UNAVAILABLE);
  });
});

describe('formatHealthFactor', () => {
  it('is infinite without debt', () => {
    expect(formatHealthFactor(0n, undefined)).toBe('∞');
  });

  it('shows two digits', () => {
    expect(formatHealthFactor(1n, 101n)).toBe('1.01');
    expect(formatHealthFactor(1n, 99n)).toBe('0.99');
  });

  it('shortens a factor in the thousands', () => {
    expect(formatHealthFactor(1n, 50_444n)).toBe('504.44');
    expect(formatHealthFactor(1n, 250_000n)).toBe('2.5K');
    expect(formatHealthFactor(1n, 3_200_000_000n)).toBe('32M');
  });

  it('has no value while the factor is unknown', () => {
    expect(formatHealthFactor(1n, undefined)).toBe(LEND_DATA_UNAVAILABLE);
    expect(formatHealthFactor(undefined, undefined)).toBe(
      LEND_DATA_UNAVAILABLE,
    );
  });
});
