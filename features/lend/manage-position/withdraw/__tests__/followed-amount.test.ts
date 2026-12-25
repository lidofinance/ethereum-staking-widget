import { getFollowedAmount, type ShownMax } from '../followed-amount';

const deposit = (maxAssets: bigint | undefined): ShownMax => ({
  maxAssets,
  isCapped: false,
});
const vaultLimit = (maxAssets: bigint): ShownMax => ({
  maxAssets,
  isCapped: true,
});

describe('getFollowedAmount', () => {
  it('moves an amount that was the whole deposit to the new deposit', () => {
    expect(
      getFollowedAmount({
        amount: 100n,
        previous: deposit(100n),
        next: deposit(101n),
      }),
    ).toBe(101n);
  });

  it('keeps an amount that was not the maximum', () => {
    expect(
      getFollowedAmount({
        amount: 99n,
        previous: deposit(100n),
        next: deposit(101n),
      }),
    ).toBeUndefined();
    expect(
      getFollowedAmount({
        amount: null,
        previous: deposit(100n),
        next: deposit(101n),
      }),
    ).toBeUndefined();
  });

  it('does not follow a maximum the vault sets', () => {
    // liquidity came back: the amount must not jump to the whole deposit
    expect(
      getFollowedAmount({
        amount: 40n,
        previous: vaultLimit(40n),
        next: deposit(100n),
      }),
    ).toBeUndefined();
    expect(
      getFollowedAmount({
        amount: 100n,
        previous: deposit(100n),
        next: vaultLimit(40n),
      }),
    ).toBeUndefined();
  });

  it('keeps the amount while a maximum is not read', () => {
    expect(
      getFollowedAmount({
        amount: 100n,
        previous: deposit(100n),
        next: deposit(undefined),
      }),
    ).toBeUndefined();
    expect(
      getFollowedAmount({
        amount: 100n,
        previous: deposit(undefined),
        next: deposit(100n),
      }),
    ).toBeUndefined();
  });

  it('keeps the amount when the maximum did not move', () => {
    expect(
      getFollowedAmount({
        amount: 100n,
        previous: deposit(100n),
        next: deposit(100n),
      }),
    ).toBeUndefined();
  });

  it('follows the deposit while the vault is limited and a fallback exit is open', () => {
    const open = (maxAssets: bigint): ShownMax => ({
      maxAssets,
      isCapped: false,
    });

    expect(
      getFollowedAmount({
        amount: 100n,
        previous: open(100n),
        next: open(101n),
      }),
    ).toBe(101n);
  });
});
