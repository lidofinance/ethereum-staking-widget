import { getRevalidationKey } from '../vault-amount-input';

const GG = 10n ** 18n;
const BALANCE = 20n * GG;

describe('getRevalidationKey', () => {
  // GGV: the vault liquidity changes, the user balance does not
  it('changes when the capacity changes and the balance does not', () => {
    const before = getRevalidationKey(BALANCE, [5n * GG, 1n]);
    const after = getRevalidationKey(BALANCE, [15n * GG, 1n]);
    expect(after).not.toBe(before);
  });

  it('changes when the minimum changes', () => {
    expect(getRevalidationKey(BALANCE, [5n * GG, 1n])).not.toBe(
      getRevalidationKey(BALANCE, [5n * GG, 2n]),
    );
  });

  it('changes when the balance changes', () => {
    expect(getRevalidationKey(BALANCE)).not.toBe(
      getRevalidationKey(BALANCE + 1n),
    );
  });

  it('changes when the limits load', () => {
    expect(getRevalidationKey(BALANCE, [undefined, undefined])).not.toBe(
      getRevalidationKey(BALANCE, [5n * GG, 1n]),
    );
  });

  // A new array in each render must not start a check
  it('stays the same for the same values in a new array', () => {
    expect(getRevalidationKey(BALANCE, [5n * GG, 1n])).toBe(
      getRevalidationKey(BALANCE, [5n * GG, 1n]),
    );
  });

  it('keeps the balance and a limit apart', () => {
    expect(getRevalidationKey(undefined, [BALANCE])).not.toBe(
      getRevalidationKey(BALANCE),
    );
  });
});
