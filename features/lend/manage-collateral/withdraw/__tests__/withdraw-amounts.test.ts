import { STETH_RATE_SCALE } from 'modules/lend';

import {
  getCollateralInToken,
  getMinWithdrawnCollateral,
  getWithdrawBreakdown,
  getWithdrawTokenRange,
  getWithdrawnCollateral,
  isInactiveLocked,
} from '../withdraw-amounts';

const ETHER = 10n ** 18n;
// 1 wstETH = 1.25 stETH
const rate = {
  wstEthPerStEth: (STETH_RATE_SCALE * 4n) / 5n,
  stEthPerWstEth: (STETH_RATE_SCALE * 5n) / 4n,
};
const limit = { min: 0n, max: 8n * ETHER, clearsInactive: false };
const wstEth = { isStEth: false, stEthRate: undefined };
const stEth = { isStEth: true, stEthRate: rate };

describe('getWithdrawTokenRange', () => {
  it('is the limit itself for the collateral token', () => {
    expect(getWithdrawTokenRange({ ...wstEth, limit })).toEqual({
      min: 0n,
      max: 8n * ETHER,
    });
  });

  it('gives the stETH the limit pays out, less the room of the unwrap', () => {
    expect(getWithdrawTokenRange({ ...stEth, limit })).toEqual({
      min: 0n,
      max: 10n * ETHER - 10n,
    });
  });

  it('rounds the stETH minimum up so that it clears the collateral one', () => {
    const range = getWithdrawTokenRange({
      ...stEth,
      limit: { ...limit, min: 3n },
    });

    // 3 wei of wstETH need 3.75 stETH wei
    expect(range?.min).toBe(4n);
  });

  it('keeps the minimum within the maximum', () => {
    const range = getWithdrawTokenRange({
      ...stEth,
      limit: { min: 4n, max: 4n, clearsInactive: true },
    });

    expect(range).toEqual({ min: 0n, max: 0n });
  });

  it('is unknown for stETH without its rate', () => {
    expect(
      getWithdrawTokenRange({ isStEth: true, stEthRate: undefined, limit }),
    ).toBeUndefined();
  });
});

describe('getWithdrawnCollateral', () => {
  it('takes the amount itself for the collateral token', () => {
    expect(getWithdrawnCollateral({ ...wstEth, limit, amount: ETHER })).toBe(
      ETHER,
    );
  });

  it('takes enough wstETH for the stETH amount and the room of the unwrap', () => {
    // (5 stETH + 10 wei) / 1.25
    expect(
      getWithdrawnCollateral({ ...stEth, limit, amount: 5n * ETHER }),
    ).toBe(4n * ETHER + 8n);
  });

  it('takes the whole limit at the maximum of the form', () => {
    const range = getWithdrawTokenRange({ ...stEth, limit });

    expect(
      getWithdrawnCollateral({ ...stEth, limit, amount: range?.max ?? 0n }),
    ).toBe(limit.max);
  });

  it('never takes more than the limit', () => {
    expect(
      getWithdrawnCollateral({ ...stEth, limit, amount: 100n * ETHER }),
    ).toBe(limit.max);
  });

  it('takes nothing for no amount and is unknown without the rate', () => {
    expect(getWithdrawnCollateral({ ...stEth, limit, amount: 0n })).toBe(0n);
    expect(
      getWithdrawnCollateral({
        isStEth: true,
        stEthRate: undefined,
        limit,
        amount: ETHER,
      }),
    ).toBeUndefined();
  });
});

describe('getCollateralInToken', () => {
  it('converts for stETH only', () => {
    expect(getCollateralInToken({ ...wstEth, collateral: 4n * ETHER })).toBe(
      4n * ETHER,
    );
    expect(getCollateralInToken({ ...stEth, collateral: 4n * ETHER })).toBe(
      5n * ETHER,
    );
    expect(
      getCollateralInToken({
        isStEth: true,
        stEthRate: undefined,
        collateral: ETHER,
      }),
    ).toBeUndefined();
  });
});

describe('getMinWithdrawnCollateral', () => {
  it('is one wei on the stETH path without a minimum', () => {
    expect(getMinWithdrawnCollateral(true, limit)).toBe(1n);
    expect(getMinWithdrawnCollateral(false, limit)).toBe(0n);
    expect(getMinWithdrawnCollateral(true, { ...limit, min: 5n })).toBe(5n);
  });
});

describe('isInactiveLocked', () => {
  const inactive = { active: 10n, activating: 2n, dust: 1n };

  it('is true for an inactive part the limit does not clear', () => {
    expect(isInactiveLocked(inactive, limit)).toBe(true);
    expect(isInactiveLocked(inactive, { ...limit, clearsInactive: true })).toBe(
      false,
    );
    expect(
      isInactiveLocked({ active: 10n, activating: 0n, dust: 0n }, limit),
    ).toBe(false);
  });
});

describe('getWithdrawBreakdown', () => {
  const buckets = {
    active: 20n * ETHER,
    activating: 2n * ETHER,
    dust: ETHER,
  };
  // the inactive part leaves first, then 12 of the active
  const clearing = { min: 3n * ETHER, max: 15n * ETHER, clearsInactive: true };

  it('shows the position as it is without a withdrawal', () => {
    expect(
      getWithdrawBreakdown({
        buckets,
        limit: clearing,
        withdrawnCollateral: undefined,
      }),
    ).toEqual({
      maturing: { before: 2n * ETHER },
      nonMaturing: { before: ETHER },
      active: { before: 20n * ETHER },
      locked: { before: 8n * ETHER },
      withdrawable: { before: 12n * ETHER },
    });
  });

  it('takes the inactive part whole and the rest from active', () => {
    expect(
      getWithdrawBreakdown({
        buckets,
        limit: clearing,
        withdrawnCollateral: 7n * ETHER,
      }),
    ).toEqual({
      maturing: { before: 2n * ETHER, after: 0n },
      nonMaturing: { before: ETHER, after: 0n },
      active: { before: 20n * ETHER, after: 16n * ETHER },
      locked: { before: 8n * ETHER },
      withdrawable: { before: 12n * ETHER, after: 8n * ETHER },
    });
  });

  it('leaves a locked inactive part and takes from active only', () => {
    const breakdown = getWithdrawBreakdown({
      buckets,
      limit: { min: 0n, max: 12n * ETHER, clearsInactive: false },
      withdrawnCollateral: 5n * ETHER,
    });

    expect(breakdown.maturing).toEqual({ before: 2n * ETHER });
    expect(breakdown.nonMaturing).toEqual({ before: ETHER });
    expect(breakdown.active).toEqual({
      before: 20n * ETHER,
      after: 15n * ETHER,
    });
    expect(breakdown.withdrawable).toEqual({
      before: 12n * ETHER,
      after: 7n * ETHER,
    });
  });

  it('has no rows for the parts the position does not have', () => {
    const breakdown = getWithdrawBreakdown({
      buckets: { active: 20n * ETHER, activating: 0n, dust: 0n },
      limit: { min: 0n, max: 0n, clearsInactive: false },
      withdrawnCollateral: undefined,
    });

    expect(breakdown.maturing).toBeUndefined();
    expect(breakdown.nonMaturing).toBeUndefined();
    expect(breakdown.locked).toEqual({ before: 20n * ETHER });
    expect(breakdown.withdrawable).toEqual({ before: 0n });
  });
});
