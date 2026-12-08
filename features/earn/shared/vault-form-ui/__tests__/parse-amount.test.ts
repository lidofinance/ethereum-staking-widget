import { maxUint256 } from 'viem';

import { parseAmount } from '../vault-amount-input';

describe('parseAmount', () => {
  it('parses a decimal string into base units', () => {
    expect(parseAmount('1.5', 18)).toBe(1_500_000_000_000_000_000n);
    expect(parseAmount('1000', 6)).toBe(1_000_000_000n);
  });

  it('accepts a value that the user is still typing', () => {
    expect(parseAmount('.', 18)).toBe(0n);
    expect(parseAmount('.5', 6)).toBe(500_000n);
    expect(parseAmount('0.', 18)).toBe(0n);
  });

  it('caps the value at maxUint256', () => {
    expect(parseAmount('9'.repeat(90), 18)).toBe(maxUint256);
  });

  it('returns null for a value it cannot parse', () => {
    expect(parseAmount('abc', 18)).toBeNull();
  });
});
