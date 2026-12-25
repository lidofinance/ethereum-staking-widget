import { followRepayMax, getFollowedRepayMax } from '../repay-max';

describe('getFollowedRepayMax', () => {
  it('is the debt when the maximum is the whole debt', () => {
    expect(getFollowedRepayMax(100n, 100n)).toBe(100n);
  });

  it('is none when the wallet sets the maximum, or there is nothing to follow', () => {
    expect(getFollowedRepayMax(60n, 100n)).toBeUndefined();
    expect(getFollowedRepayMax(undefined, 100n)).toBeUndefined();
    expect(getFollowedRepayMax(0n, 0n)).toBeUndefined();
    expect(getFollowedRepayMax(100n, undefined)).toBeUndefined();
  });
});

describe('followRepayMax', () => {
  // the amount and the compared maximum as the form keeps them between polls
  const followAll = (debts: (bigint | undefined)[], start: bigint) => {
    let previous = { token: 'WETH', max: start as bigint | undefined };
    let amount: bigint | null = start;
    return debts.map((followedMax) => {
      const step = followRepayMax({
        previous,
        token: 'WETH',
        amount,
        followedMax,
      });
      previous = step.next;
      if (step.amount !== undefined) amount = step.amount;
      return amount;
    });
  };

  it('keeps following the debt through every rise', () => {
    expect(followAll([101n, 102n, 103n, 104n], 100n)).toEqual([
      101n,
      102n,
      103n,
      104n,
    ]);
  });

  it('follows the debt down as well', () => {
    expect(followAll([101n, 99n, 100n], 100n)).toEqual([101n, 99n, 100n]);
  });

  it('keeps the amount while the maximum is not read, and follows after', () => {
    expect(followAll([101n, undefined, undefined, 103n], 100n)).toEqual([
      101n,
      101n,
      101n,
      103n,
    ]);
  });

  it('leaves an amount that is not the whole debt', () => {
    const step = followRepayMax({
      previous: { token: 'WETH', max: 100n },
      token: 'WETH',
      amount: 40n,
      followedMax: 101n,
    });

    expect(step.amount).toBeUndefined();
    expect(step.next.max).toBe(101n);
  });

  it('starts over in another token', () => {
    const step = followRepayMax({
      previous: { token: 'ETH', max: 100n },
      token: 'WETH',
      amount: 100n,
      followedMax: 101n,
    });

    expect(step.amount).toBeUndefined();
    expect(step.next).toEqual({ token: 'WETH', max: 101n });
  });
});
