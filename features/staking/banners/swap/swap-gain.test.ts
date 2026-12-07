import { describe, expect, it } from 'vitest';

import { PARTNER_FEE_PCT } from 'modules/dexes/cowswap';

import { getSwapGainPercent } from './swap-gain';

describe('getSwapGainPercent', () => {
  it('takes the Lido fee off the rate', () => {
    expect(getSwapGainPercent(1.01)).toBeCloseTo(
      (1.01 * (1 - PARTNER_FEE_PCT / 100) - 1) * 100,
    );
    expect(getSwapGainPercent(1.01)).toBeLessThan(1);
  });

  it('is negative when the fee eats the discount', () => {
    expect(getSwapGainPercent(1)).toBeLessThan(0);
  });
});
