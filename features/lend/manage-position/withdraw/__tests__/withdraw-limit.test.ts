import {
  getLendWithdrawLimit,
  getLendWithdrawRoute,
  isWholeDepositWithdrawal,
} from '../withdraw-limit';

const position = {
  supplyAssets: 100n,
  supplyShares: 90n,
  maxWithdraw: 100n,
  maxRedeem: 90n,
};

describe('getLendWithdrawLimit', () => {
  it('is the whole deposit when the vault can cover it', () => {
    expect(getLendWithdrawLimit(position)).toEqual({
      maxAssets: 100n,
      isLimited: false,
      isCapped: false,
    });
  });

  it('stops at what the vault releases now', () => {
    expect(
      getLendWithdrawLimit({ ...position, maxWithdraw: 40n, maxRedeem: 36n }),
    ).toEqual({ maxAssets: 40n, isLimited: true, isCapped: true });
  });

  it('is not limited by an asset limit of an older block', () => {
    // the deposit grew by interest since the limit was read
    expect(getLendWithdrawLimit({ ...position, supplyAssets: 101n })).toEqual({
      maxAssets: 101n,
      isLimited: false,
      isCapped: false,
    });
  });

  it('does not lower the amount for limits that are not read', () => {
    expect(
      getLendWithdrawLimit({
        ...position,
        maxWithdraw: undefined,
        maxRedeem: undefined,
      }),
    ).toEqual({ maxAssets: 100n, isLimited: false, isCapped: false });
  });

  it('has no amount when the vault is limited and its asset limit is not read', () => {
    expect(
      getLendWithdrawLimit({
        ...position,
        maxRedeem: 36n,
        maxWithdraw: undefined,
      }),
    ).toEqual({ maxAssets: undefined, isLimited: true, isCapped: true });
  });

  it('has no amount with bad debt until the limits are read', () => {
    const unread = {
      ...position,
      maxWithdraw: undefined,
      maxRedeem: undefined,
    };

    expect(
      getLendWithdrawLimit({ ...unread, hasBadDebt: true }).maxAssets,
    ).toBeUndefined();
    expect(
      getLendWithdrawLimit({ ...position, hasBadDebt: true }).maxAssets,
    ).toBe(100n);
  });

  it('has no amount until the deposit is read', () => {
    expect(
      getLendWithdrawLimit({ ...position, supplyAssets: undefined }).maxAssets,
    ).toBeUndefined();
  });
});

describe('isWholeDepositWithdrawal', () => {
  it('is true for the whole deposit and above it', () => {
    expect(isWholeDepositWithdrawal({ ...position, amount: 100n })).toBe(true);
    expect(isWholeDepositWithdrawal({ ...position, amount: 101n })).toBe(true);
  });

  it('is false for a part of the deposit', () => {
    expect(isWholeDepositWithdrawal({ ...position, amount: 99n })).toBe(false);
  });

  it('is false when the vault cannot cover the whole deposit', () => {
    expect(
      isWholeDepositWithdrawal({ ...position, maxRedeem: 89n, amount: 100n }),
    ).toBe(false);
  });
});

describe('getLendWithdrawLimit with a fallback exit', () => {
  const limited = { ...position, maxWithdraw: 40n, maxRedeem: 36n };

  it('takes the whole deposit over the liquidity', () => {
    expect(getLendWithdrawLimit({ ...limited, hasFallbackExit: true })).toEqual(
      { maxAssets: 100n, isLimited: true, isCapped: false },
    );
  });

  it('stops at the liquidity while the market has bad debt', () => {
    expect(
      getLendWithdrawLimit({
        ...limited,
        hasFallbackExit: true,
        hasBadDebt: true,
      }),
    ).toEqual({ maxAssets: 40n, isLimited: true, isCapped: true });
  });
});

describe('getLendWithdrawRoute', () => {
  const limited = {
    ...position,
    maxWithdraw: 40n,
    maxRedeem: 36n,
    hasFallbackExit: true,
  };

  it('leaves through the vault within its liquidity', () => {
    expect(getLendWithdrawRoute({ ...limited, amount: 40n })).toBe('vault');
    expect(
      getLendWithdrawRoute({
        ...position,
        hasFallbackExit: true,
        amount: 100n,
      }),
    ).toBe('vault');
  });

  it('goes over the liquidity for a larger part and for the whole deposit', () => {
    expect(getLendWithdrawRoute({ ...limited, amount: 41n })).toBe('fallback');
    expect(getLendWithdrawRoute({ ...limited, amount: 100n })).toBe('fallback');
  });

  it('judges the whole deposit by shares, not by an asset limit of an older block', () => {
    expect(
      getLendWithdrawRoute({
        ...position,
        supplyAssets: 101n,
        hasFallbackExit: true,
        amount: 101n,
      }),
    ).toBe('vault');
  });

  it('agrees with the limit when the asset limit is of an older block', () => {
    // the shares say the vault covers the deposit; the asset limit lags
    expect(
      getLendWithdrawRoute({
        ...position,
        supplyAssets: 105n,
        maxWithdraw: 100n,
        hasFallbackExit: true,
        amount: 103n,
      }),
    ).toBe('vault');
  });

  it('never goes over the liquidity with bad debt or without the exit', () => {
    expect(
      getLendWithdrawRoute({ ...limited, hasBadDebt: true, amount: 41n }),
    ).toBe('vault');
    expect(
      getLendWithdrawRoute({ ...limited, hasFallbackExit: false, amount: 41n }),
    ).toBe('vault');
  });

  it('is not known while the limits are not read', () => {
    expect(
      getLendWithdrawRoute({ ...limited, maxWithdraw: undefined, amount: 41n }),
    ).toBeUndefined();
    expect(
      getLendWithdrawRoute({ ...limited, maxRedeem: undefined, amount: 100n }),
    ).toBeUndefined();
    expect(
      getLendWithdrawRoute({ ...limited, supplyAssets: undefined, amount: 1n }),
    ).toBeUndefined();
  });
});
