import { describe, expect, it } from 'vitest';

import { getRepayAction } from '../repay-action';

describe('getRepayAction', () => {
  it('is a repay without a collateral amount', () => {
    expect(getRepayAction({ amount: 5n, collateralAmount: null })).toBe(
      'repay',
    );
    expect(getRepayAction({ amount: 5n, collateralAmount: 0n })).toBe('repay');
    expect(getRepayAction({ amount: null, collateralAmount: null })).toBe(
      'repay',
    );
  });

  it('is a withdrawal with a collateral amount alone', () => {
    expect(getRepayAction({ amount: null, collateralAmount: 3n })).toBe(
      'withdraw',
    );
    expect(getRepayAction({ amount: 0n, collateralAmount: 3n })).toBe(
      'withdraw',
    );
  });

  it('is both with the two amounts', () => {
    expect(getRepayAction({ amount: 5n, collateralAmount: 3n })).toBe('both');
  });
});
