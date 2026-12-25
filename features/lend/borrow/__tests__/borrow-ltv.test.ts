import { WAD } from 'modules/lend';

import { remainingBorrow } from 'modules/lend';

import { getBorrowForLtv, getSliderLtvSteps, toLtvSteps } from '../borrow-ltv';

const ETHER = 10n ** 18n;
const args = {
  collateralValue: 100n * ETHER,
  debt: 20n * ETHER,
  max: 60n * ETHER,
  decimals: 18,
};

describe('toLtvSteps', () => {
  it('counts hundredths of a percent, rounded down', () => {
    expect(toLtvSteps(WAD / 2n)).toBe(5000);
    expect(toLtvSteps((WAD * 9_999n) / 100_000n)).toBe(999);
    expect(toLtvSteps(0n)).toBe(0);
  });
});

describe('getBorrowForLtv', () => {
  it('gives the loan that brings the position to the LTV', () => {
    // 50% of 100 is a debt of 50: 30 more
    expect(getBorrowForLtv({ ...args, ltvSteps: 5000 })).toBe(30n * ETHER);
  });

  it('gives no loan at or under the present LTV', () => {
    expect(getBorrowForLtv({ ...args, ltvSteps: 2000 })).toBeNull();
    expect(getBorrowForLtv({ ...args, ltvSteps: 0 })).toBeNull();
  });

  it('stops at the maximum', () => {
    expect(getBorrowForLtv({ ...args, ltvSteps: 8000 })).toBe(60n * ETHER);
    expect(getBorrowForLtv({ ...args, ltvSteps: 9500 })).toBe(60n * ETHER);
  });

  it('gives no loan when nothing can be borrowed', () => {
    expect(getBorrowForLtv({ ...args, max: 0n, ltvSteps: 5000 })).toBeNull();
  });

  it('cuts the amount to the shown digits', () => {
    const uneven = {
      ...args,
      collateralValue: 12_345_678_912_345_678_900_000n,
      max: 10n ** 30n,
    };

    // 33.33% of 12345.6789… less the debt of 20: 4094.81478…
    expect(getBorrowForLtv({ ...uneven, ltvSteps: 3333 })).toBe(
      4094814700000000000000n,
    );
  });

  it('keeps an amount under the shown digits', () => {
    const tiny = { ...args, collateralValue: 10n ** 9n, debt: 0n };

    expect(getBorrowForLtv({ ...tiny, ltvSteps: 5000 })).toBe(5n * 10n ** 8n);
  });
});

describe('getSliderLtvSteps', () => {
  it('is the value of the slider under its last step', () => {
    expect(getSliderLtvSteps(0, 9437)).toBe(0);
    expect(getSliderLtvSteps(5000, 9437)).toBe(5000);
    expect(getSliderLtvSteps(9420, 9437)).toBe(9420);
  });

  it('is the maximum at the last whole step, where the slider stops', () => {
    expect(getSliderLtvSteps(9430, 9437)).toBe(9437);
    expect(getSliderLtvSteps(9437, 9437)).toBe(9437);
    expect(getSliderLtvSteps(9400, 9400)).toBe(9400);
  });
});

describe('the slider at its maximum', () => {
  it('gives the whole room of the position', () => {
    const maxLtv = (WAD * 94n) / 100n;
    const activeValue = 1_234_567_891n;
    const debt = 100_123_456n;
    const room = remainingBorrow(activeValue, maxLtv, debt);

    expect(
      getBorrowForLtv({
        ltvSteps: getSliderLtvSteps(toLtvSteps(maxLtv), toLtvSteps(maxLtv)),
        collateralValue: activeValue,
        debt,
        max: room,
        decimals: 6,
      }),
    ).toBe(room);
  });
});
