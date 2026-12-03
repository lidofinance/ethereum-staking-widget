import { describe, expect, it } from 'vitest';

import { stethByWsteth } from '../../../../../utils';

import { toWstethLimits } from './reads';

// a rate where wstETH ↔ stETH rounding bites: 3 shares per 7 stETH
const TOTALS = { totalShares: 3n, totalEther: 7n };

describe('toWstethLimits', () => {
  it('rounds the min up: its unwrap still reaches the stETH min', () => {
    const { min } = toWstethLimits(TOTALS, 100n, 1000n);
    expect(stethByWsteth(TOTALS, min)).toBeGreaterThanOrEqual(100n);
    expect(stethByWsteth(TOTALS, min - 1n)).toBeLessThan(100n);
  });

  it('rounds the max down: its unwrap stays within the stETH max', () => {
    const { max } = toWstethLimits(TOTALS, 100n, 1000n);
    expect(stethByWsteth(TOTALS, max)).toBeLessThanOrEqual(1000n);
  });
});
