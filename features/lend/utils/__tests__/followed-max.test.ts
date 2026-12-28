import {
  getComparedMax,
  getFollowedMax,
  getFollowedMaxDown,
} from '../followed-max';

describe('getFollowedMax', () => {
  it('moves an amount that was the whole maximum', () => {
    expect(getFollowedMax({ amount: 10n, previousMax: 10n, nextMax: 9n })).toBe(
      9n,
    );
    expect(getFollowedMax({ amount: 10n, previousMax: 10n, nextMax: 0n })).toBe(
      0n,
    );
  });

  it('does not take a zero amount for a chosen maximum', () => {
    expect(
      getFollowedMax({ amount: 0n, previousMax: 0n, nextMax: 9n }),
    ).toBeUndefined();
  });

  it('keeps any other amount', () => {
    expect(
      getFollowedMax({ amount: 5n, previousMax: 10n, nextMax: 9n }),
    ).toBeUndefined();
    expect(
      getFollowedMax({ amount: null, previousMax: 10n, nextMax: 9n }),
    ).toBeUndefined();
  });

  it('keeps the amount when the maximum did not move or is not read', () => {
    expect(
      getFollowedMax({ amount: 10n, previousMax: 10n, nextMax: 10n }),
    ).toBeUndefined();
    expect(
      getFollowedMax({ amount: 10n, previousMax: undefined, nextMax: 9n }),
    ).toBeUndefined();
    expect(
      getFollowedMax({ amount: 10n, previousMax: 10n, nextMax: undefined }),
    ).toBeUndefined();
  });
});

describe('getFollowedMaxDown', () => {
  it('follows the maximum down', () => {
    expect(
      getFollowedMaxDown({ amount: 10n, previousMax: 10n, nextMax: 9n }),
    ).toBe(9n);
  });

  it('does not follow the maximum up', () => {
    expect(
      getFollowedMaxDown({ amount: 10n, previousMax: 10n, nextMax: 50n }),
    ).toBeUndefined();
  });

  it('keeps an amount that was not the maximum', () => {
    expect(
      getFollowedMaxDown({ amount: 5n, previousMax: 10n, nextMax: 9n }),
    ).toBeUndefined();
  });
});

describe('getComparedMax', () => {
  it('takes a new maximum', () => {
    expect(getComparedMax({ amount: 5n, previousMax: 10n, nextMax: 9n })).toBe(
      9n,
    );
    expect(
      getComparedMax({ amount: null, previousMax: undefined, nextMax: 9n }),
    ).toBe(9n);
  });

  it('keeps the last maximum while the next one is not read', () => {
    expect(
      getComparedMax({ amount: 10n, previousMax: 10n, nextMax: undefined }),
    ).toBe(10n);
  });

  it('keeps the maximum an amount stands at when the next one rose', () => {
    expect(
      getComparedMax({ amount: 10n, previousMax: 10n, nextMax: 12n }),
    ).toBe(10n);
  });

  it('lets an amount at the maximum follow a rise and then a fall', () => {
    // 74, then 75, then 73.9: the amount stays, then follows down
    const afterRise = getComparedMax({
      amount: 740n,
      previousMax: 740n,
      nextMax: 750n,
    });

    expect(
      getFollowedMaxDown({
        amount: 740n,
        previousMax: afterRise,
        nextMax: 739n,
      }),
    ).toBe(739n);
  });
});
