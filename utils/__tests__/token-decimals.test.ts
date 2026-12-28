import { describe, expect, it } from 'vitest';

import { getTokenDecimals } from '../token-decimals';

describe('getTokenDecimals', () => {
  it('returns 6 for USDC and USDT in any letter case', () => {
    expect(getTokenDecimals('USDC')).toBe(6);
    expect(getTokenDecimals('usdt')).toBe(6);
  });

  it('returns 18 for other tokens and for no token', () => {
    expect(getTokenDecimals('USDe')).toBe(18);
    expect(getTokenDecimals('stETH')).toBe(18);
    expect(getTokenDecimals()).toBe(18);
  });
});
