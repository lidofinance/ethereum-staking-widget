import { describe, expect, it } from 'vitest';

import { WAD, apySpread, healthLabel, intrinsicApy } from 'modules/lend/math';
import { formatHealth, formatCurrentLtv } from './values';

describe('Lend position metrics', () => {
  it('compounds the raw SMA APR daily before applying the debt weight', () => {
    const yieldApy = intrinsicApy(3.149);
    expect(yieldApy).toBeCloseTo(100 * ((1 + 0.03149 / 365) ** 365 - 1), 10);
    expect(apySpread(yieldApy, 4, WAD)).toBeLessThan(0);
    expect(apySpread(yieldApy, 4, WAD / 2n)).toBeGreaterThan(0);
  });

  it('keeps unknown rates and missing collateral prices distinct from zero debt', () => {
    expect(intrinsicApy(Infinity)).toBeUndefined();
    expect(apySpread(undefined, 4, WAD)).toBeUndefined();
    expect(apySpread(3, undefined, WAD)).toBeUndefined();
    expect(apySpread(3, 4, undefined)).toBeUndefined();
    expect(apySpread(3, undefined, 0n)).toBe(3);
    expect(apySpread(0, 0, WAD)).toBe(0);
    expect(healthLabel(0n, undefined, WAD)).toBe('Safe');
    expect(healthLabel(1n, undefined, WAD)).toBeUndefined();
    expect(healthLabel(undefined, 1n, WAD)).toBeUndefined();
  });

  it('compares exact debt at the health thresholds, before display rounding', () => {
    const lltv = (98n * WAD) / 100n;
    expect(healthLabel(49n * WAD - 1n, 100n * WAD, lltv)).toBe('Safe');
    expect(healthLabel(49n * WAD, 100n * WAD, lltv)).toBe('Moderate');
    expect(healthLabel((784n * WAD) / 10n - 1n, 100n * WAD, lltv)).toBe(
      'Moderate',
    );
    expect(healthLabel((784n * WAD) / 10n, 100n * WAD, lltv)).toBe('Risky');
  });

  it('floors current LTV and preserves two digits of health before compact notation', () => {
    expect(formatCurrentLtv(WAD / 2n + 1n)).toBe('50%');
    expect(formatCurrentLtv(1n)).toBe('0%');
    expect(formatCurrentLtv(WAD / 10_000n)).toBe('0.01%');
    expect(formatHealth(1n, 100n)).toBe('1.00');
    expect(formatCurrentLtv(0n)).toBe('0%');
    expect(formatHealth(1n, 99n)).toBe('0.99');
    expect(formatHealth(1n, 100_000n)).toBe('1K');
    expect(formatHealth(0n, undefined)).toBe('∞');
  });
});
