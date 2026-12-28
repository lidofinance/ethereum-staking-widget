import {
  LEND_MARKET_FROZEN,
  LEND_MARKET_PAUSED,
  LEND_POSITION_UNAVAILABLE,
} from '../../consts';
import {
  ACCOUNT_RESTRICTED,
  INSUFFICIENT_CAPACITY,
  INSUFFICIENT_LIQUIDITY,
  LIMIT_CHANGED,
  checkBorrowAtSend,
  getBorrowBlockReason,
  getBorrowLimit,
  getOverLimitText,
} from '../borrow-rules';

const ETHER = 10n ** 18n;
const open = { isBanned: false, isPaused: false, isFrozen: false };

describe('getBorrowLimit', () => {
  it('is what the collateral backs while the market has it', () => {
    expect(getBorrowLimit({ room: 5n * ETHER, liquidity: 9n * ETHER })).toEqual(
      { max: 5n * ETHER, isLiquidityLimited: false },
    );
    expect(getBorrowLimit({ room: 5n * ETHER, liquidity: 5n * ETHER })).toEqual(
      { max: 5n * ETHER, isLiquidityLimited: false },
    );
  });

  it('is what the market has when that is less', () => {
    expect(getBorrowLimit({ room: 5n * ETHER, liquidity: 2n * ETHER })).toEqual(
      { max: 2n * ETHER, isLiquidityLimited: true },
    );
  });
});

describe('getOverLimitText', () => {
  it('names what sets the limit', () => {
    expect(getOverLimitText({ max: 1n, isLiquidityLimited: false })).toBe(
      INSUFFICIENT_CAPACITY,
    );
    expect(getOverLimitText({ max: 1n, isLiquidityLimited: true })).toBe(
      INSUFFICIENT_LIQUIDITY,
    );
  });
});

describe('getBorrowBlockReason', () => {
  it('has no reason while loans are given', () => {
    expect(getBorrowBlockReason(open)).toBeUndefined();
  });

  it('names the account before the market, and a pause before a freeze', () => {
    const all = { isBanned: true, isPaused: true, isFrozen: true };

    expect(getBorrowBlockReason(all)).toBe(ACCOUNT_RESTRICTED);
    expect(getBorrowBlockReason({ ...all, isBanned: false })).toBe(
      LEND_MARKET_PAUSED,
    );
    expect(getBorrowBlockReason({ ...open, isFrozen: true })).toBe(
      LEND_MARKET_FROZEN,
    );
  });
});

describe('checkBorrowAtSend', () => {
  const now = { ...open, room: 5n * ETHER, liquidity: 50n * ETHER };

  it('sends what the form showed, however the limit grew', () => {
    expect(checkBorrowAtSend({ ...now, amount: 3n * ETHER })).toEqual({
      assets: 3n * ETHER,
    });
    expect(
      checkBorrowAtSend({ ...now, room: 50n * ETHER, amount: 5n * ETHER }),
    ).toEqual({ assets: 5n * ETHER });
  });

  it('sends the whole limit when it moved a little under the amount', () => {
    const room = 5n * ETHER - 1000n;

    expect(checkBorrowAtSend({ ...now, room, amount: 5n * ETHER })).toEqual({
      assets: room,
    });
  });

  it('counts the limit by the market too', () => {
    expect(
      checkBorrowAtSend({ ...now, liquidity: 2n * ETHER, amount: 3n * ETHER }),
    ).toEqual({ refusal: LIMIT_CHANGED });
  });

  it('refuses when the limit moved further, or is not known', () => {
    expect(
      checkBorrowAtSend({ ...now, room: 4n * ETHER, amount: 5n * ETHER }),
    ).toEqual({ refusal: LIMIT_CHANGED });
    expect(checkBorrowAtSend({ ...now, room: 0n, amount: ETHER })).toEqual({
      refusal: LIMIT_CHANGED,
    });
    expect(
      checkBorrowAtSend({ ...now, room: undefined, amount: ETHER }),
    ).toEqual({ refusal: LEND_POSITION_UNAVAILABLE });
  });

  it('names a market or an account that stopped taking loans', () => {
    expect(
      checkBorrowAtSend({ ...now, isPaused: true, amount: ETHER }),
    ).toEqual({ refusal: LEND_MARKET_PAUSED });
    expect(
      checkBorrowAtSend({ ...now, isBanned: true, amount: ETHER }),
    ).toEqual({ refusal: ACCOUNT_RESTRICTED });
  });
});
