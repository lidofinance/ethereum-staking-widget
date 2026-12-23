import { getFollowedMax } from '../followed-max';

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
