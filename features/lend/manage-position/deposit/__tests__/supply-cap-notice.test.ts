import { isLimitedBySupplyCap } from '../supply-cap-notice';

const args = {
  amount: 10n,
  spendableBalance: 100n,
  depositRoom: 10n,
  isPaused: false,
};

describe('isLimitedBySupplyCap', () => {
  it('is true when the amount reached a room below the balance', () => {
    expect(isLimitedBySupplyCap(args)).toBe(true);
    expect(isLimitedBySupplyCap({ ...args, amount: 11n })).toBe(true);
  });

  it('is false under the room', () => {
    expect(isLimitedBySupplyCap({ ...args, amount: 9n })).toBe(false);
    expect(isLimitedBySupplyCap({ ...args, amount: null })).toBe(false);
  });

  it('is false when the balance, not the room, is the limit', () => {
    expect(isLimitedBySupplyCap({ ...args, spendableBalance: 10n })).toBe(
      false,
    );
  });

  it('is true for a full market, with or without an amount', () => {
    expect(
      isLimitedBySupplyCap({ ...args, depositRoom: 0n, amount: null }),
    ).toBe(true);
  });

  it('is false for a paused market and for a room that is not read', () => {
    expect(
      isLimitedBySupplyCap({ ...args, depositRoom: 0n, isPaused: true }),
    ).toBe(false);
    expect(isLimitedBySupplyCap({ ...args, depositRoom: undefined })).toBe(
      false,
    );
  });
});
