import { formatUnits, maxUint256 } from 'viem';
import { describe, expect, it } from 'vitest';

import { parseLendAmount, sliderAmount, sliderBps } from '..';

describe('amount input', () => {
  it.each([0, 6, 18])(
    'round trips every base unit at %i decimals',
    (decimals) => {
      for (const value of [0n, 1n, 2n ** 53n + 1n, maxUint256]) {
        const field = formatUnits(value, decimals);
        expect(parseLendAmount(field, decimals)).toBe(value);
        expect(parseLendAmount(field.replace('.', ','), decimals)).toBe(value);
      }
      expect(
        parseLendAmount('0.' + '0'.repeat(decimals) + '1', decimals),
      ).toBeUndefined();
    },
  );

  it.each([
    '',
    ' ',
    '1 ',
    ' 1',
    '1\n',
    '1 000',
    '+1',
    '-1',
    '.',
    '1.',
    '.1',
    '1.2.3',
    '1,2.3',
    '1,2,3',
    '1e10',
    '0x1',
    'NaN',
    'Infinity',
    '0'.repeat(80),
    String(maxUint256 + 1n),
  ])('rejects invalid pasted input %j', (input) => {
    expect(parseLendAmount(input, 0)).toBeUndefined();
    expect(parseLendAmount(input, 18)).toBeUndefined();
  });

  it('rejects unsupported token metadata', () => {
    for (const decimals of [-1, 0.1, 19, NaN])
      expect(parseLendAmount('1', decimals)).toBeUndefined();
  });
});

describe('basis point slider', () => {
  const range = { min: 31n, max: 2n ** 100n + 31n };
  it('maps endpoints exactly without leaving a nonzero minimum or rounding up', () => {
    expect(sliderAmount(range, 0n)).toBe(range.min);
    expect(sliderAmount(range, 10000n)).toBe(range.max);
    let last = range.min;
    for (const bps of [0n, 1n, 199n, 5000n, 9999n, 10000n]) {
      const amount = sliderAmount(range, bps);
      if (amount === undefined) throw new Error('Expected a valid limit');
      expect(amount).toBeGreaterThanOrEqual(last);
      expect(sliderBps(range, amount)).toBeLessThanOrEqual(bps);
      expect(sliderBps(range, amount)).toBeGreaterThanOrEqual(bps - 1n);
      last = amount;
    }
  });

  it('handles dust, single-point ranges and invalid amounts', () => {
    expect(sliderAmount({ min: 0n, max: 1n }, 9999n)).toBe(0n);
    expect(sliderBps({ min: 5n, max: 5n }, 5n)).toBe(10000n);
    expect(sliderBps(range, range.min - 1n)).toBeUndefined();
    expect(sliderBps(range, range.max + 1n)).toBeUndefined();
    expect(sliderAmount(range, 10001n)).toBeUndefined();
    expect(sliderAmount(range, -1n)).toBeUndefined();
  });
});
