import { getShortenedTokenAmount } from '../utils';

const FALLBACK = '—';

const shorten = (actual: string, trimmed = actual) =>
  getShortenedTokenAmount({ actual, trimmed, fallback: FALLBACK });

describe('getShortenedTokenAmount', () => {
  it('shows an amount below a thousand in full', () => {
    expect(shorten('53.108612', '53.1086')).toBe('53.1086');
    expect(shorten('999.99999', '999.9999')).toBe('999.9999');
    expect(shorten('0.0', '0.0')).toBe('0.0');
  });

  it('shortens an amount from a thousand up', () => {
    expect(shorten('1000')).toBe('1K');
    expect(shorten('50123.0')).toBe('50.1K');
    expect(shorten('123456789.5')).toBe('123.5M');
  });

  it('shortens an amount whose trimmed text is cut', () => {
    expect(shorten('12345678.123456', '12345678.123...')).toBe('12.3M');
  });
});
