import {
  getLendWithdrawLimit,
  isWholeDepositWithdrawal,
} from '../withdraw-limit';

const position = {
  supplyAssets: 100n,
  supplyShares: 90n,
  maxWithdraw: 100n,
  maxRedeem: 90n,
};

describe('getLendWithdrawLimit', () => {
  it('is the whole deposit when the vault can pay it', () => {
    expect(getLendWithdrawLimit(position)).toEqual({
      maxAssets: 100n,
      isLimited: false,
    });
  });

  it('stops at what the vault pays out now', () => {
    expect(
      getLendWithdrawLimit({ ...position, maxWithdraw: 40n, maxRedeem: 36n }),
    ).toEqual({ maxAssets: 40n, isLimited: true });
  });

  it('is not limited by an asset limit of an older block', () => {
    // the deposit grew by interest since the limit was read
    expect(getLendWithdrawLimit({ ...position, supplyAssets: 101n })).toEqual({
      maxAssets: 101n,
      isLimited: false,
    });
  });

  it('does not lower the amount for limits that are not read', () => {
    expect(
      getLendWithdrawLimit({
        ...position,
        maxWithdraw: undefined,
        maxRedeem: undefined,
      }),
    ).toEqual({ maxAssets: 100n, isLimited: false });
  });

  it('has no amount when the vault is limited and its asset limit is not read', () => {
    expect(
      getLendWithdrawLimit({
        ...position,
        maxRedeem: 36n,
        maxWithdraw: undefined,
      }),
    ).toEqual({ maxAssets: undefined, isLimited: true });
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

  it('is false when the vault cannot pay the whole deposit', () => {
    expect(
      isWholeDepositWithdrawal({ ...position, maxRedeem: 89n, amount: 100n }),
    ).toBe(false);
  });
});
