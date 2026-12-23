import { WAD } from 'modules/lend';

import {
  LEND_DATA_UNAVAILABLE,
  formatHealthFactor,
  formatPlainPercent,
  formatRatePercent,
  formatWadPercent,
} from '../format';

it('shows a dash for a value that is not read', () => {
  expect(LEND_DATA_UNAVAILABLE).toBe('—');
});

describe('formatPlainPercent', () => {
  it('keeps two digits and drops them when they are zeros', () => {
    expect(formatPlainPercent(1.561)).toBe('1.56%');
    expect(formatPlainPercent(3.9)).toBe('3.90%');
    expect(formatPlainPercent(2)).toBe('2%');
    expect(formatPlainPercent(0)).toBe('0%');
    expect(formatPlainPercent(-0.426)).toBe('-0.43%');
  });

  it('does not show a value below the last digit as zero', () => {
    expect(formatPlainPercent(0.009)).toBe('<0.01%');
    expect(formatPlainPercent(-0.001)).toBe('>-0.01%');
    expect(formatPlainPercent(0.01)).toBe('0.01%');
  });

  it('has no value for a percent that is not read', () => {
    expect(formatPlainPercent(undefined)).toBe(LEND_DATA_UNAVAILABLE);
    expect(formatPlainPercent(Number.NaN)).toBe(LEND_DATA_UNAVAILABLE);
  });
});

describe('formatRatePercent', () => {
  it('shows a live rate like a plain percent', () => {
    expect(formatRatePercent(1.561)).toBe('1.56%');
    expect(formatRatePercent(0.009)).toBe('<0.01%');
  });

  it('has no value for a zero rate and for a rate that is not read', () => {
    expect(formatRatePercent(0)).toBe(LEND_DATA_UNAVAILABLE);
    expect(formatRatePercent(undefined)).toBe(LEND_DATA_UNAVAILABLE);
  });
});

describe('formatWadPercent', () => {
  it('floors a WAD ratio to two digits', () => {
    expect(formatWadPercent(15_999_999_999_999_999n)).toBe('1.59%');
    expect(formatWadPercent(undefined)).toBe(LEND_DATA_UNAVAILABLE);
  });

  it('drops trailing zeros', () => {
    expect(formatWadPercent((98n * WAD) / 100n)).toBe('98%');
    expect(formatWadPercent((965n * WAD) / 1000n)).toBe('96.5%');
    expect(formatWadPercent((9n * WAD) / 10n)).toBe('90%');
    expect(formatWadPercent(0n)).toBe('0%');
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
