import { parseUnits } from 'viem';

import { formatBalance } from 'utils/formatBalance';

import { LEND_MARKET_PAUSED, LEND_POSITION_UNAVAILABLE } from '../../consts';
import {
  BALANCE_CHANGED,
  BALANCE_TOO_LOW,
  DEBT_CHANGED,
  GAS_NOT_PRICED,
  NOTHING_TO_REPAY,
  checkRepayAtSend,
  getChosenWholeDebt,
  isChosenWholeDebt,
} from '../repay-rules';

const ETHER = 10n ** 18n;
const part = {
  amount: 3n * ETHER,
  chosenWholeDebt: undefined,
  debt: 10n * ETHER,
  borrowShares: 9_000_000n,
  balance: 100n * ETHER,
  gasReserve: 0n,
  isPaused: false,
};
const whole = { ...part, amount: 10n * ETHER, chosenWholeDebt: 10n * ETHER };

describe('getChosenWholeDebt', () => {
  const debt = 74_048_412_345_678_901_234n;
  const base = { debt, payable: 100n * ETHER, loanDecimals: 18 };

  it('is the debt for the debt itself', () => {
    expect(getChosenWholeDebt({ ...base, amount: debt })).toBe(debt);
  });

  it('is the debt for the debt as the page writes it', () => {
    expect(
      getChosenWholeDebt({ ...base, amount: 74_048_400_000_000_000_000n }),
    ).toBe(debt);
  });

  it.each([
    [74_048_412_345_678_901_234n, 18],
    [1_048_024_682n, 6],
    [12_300_000_000_000_000_000n, 18],
    [12n * ETHER, 18],
    [190_000_000_000_000n, 18],
  ])('takes what the formatter shows for %s', (shownDebt, loanDecimals) => {
    const written = formatBalance(shownDebt, {
      decimals: loanDecimals,
    }).trimmed;

    expect(
      getChosenWholeDebt({
        amount: parseUnits(written, loanDecimals),
        debt: shownDebt,
        payable: shownDebt,
        loanDecimals,
      }),
    ).toBe(shownDebt);
  });

  it('is none for any other amount', () => {
    for (const amount of [
      74_048_300_000_000_000_000n,
      74_048_500_000_000_000_000n,
      null,
    ])
      expect(getChosenWholeDebt({ ...base, amount })).toBeUndefined();
  });

  it('is none when the wallet does not cover the debt', () => {
    expect(
      getChosenWholeDebt({ ...base, amount: debt, payable: debt - 1n }),
    ).toBeUndefined();
    expect(
      getChosenWholeDebt({ ...base, amount: debt, payable: undefined }),
    ).toBeUndefined();
  });

  it('is none without a debt, and for a debt written as zero', () => {
    expect(
      getChosenWholeDebt({ ...base, amount: 10n, debt: undefined }),
    ).toBeUndefined();
    expect(
      getChosenWholeDebt({ ...base, amount: 0n, debt: 5n }),
    ).toBeUndefined();
  });
});

describe('isChosenWholeDebt', () => {
  it('holds while the debt grows by its interest', () => {
    expect(isChosenWholeDebt(10n * ETHER, 10n * ETHER)).toBe(true);
    expect(
      isChosenWholeDebt(10n * ETHER, 10n * ETHER + ETHER / 100n + 1n),
    ).toBe(true);
    // a debt that fell is still the chosen one
    expect(isChosenWholeDebt(10n * ETHER, 4n * ETHER)).toBe(true);
  });

  it('ends when the debt grew by more', () => {
    expect(
      isChosenWholeDebt(10n * ETHER, 10n * ETHER + ETHER / 100n + 2n),
    ).toBe(false);
    expect(isChosenWholeDebt(10n * ETHER, 100n * ETHER)).toBe(false);
  });

  it('is false without a choice or a debt', () => {
    expect(isChosenWholeDebt(null, 10n)).toBe(false);
    expect(isChosenWholeDebt(undefined, 10n)).toBe(false);
    expect(isChosenWholeDebt(10n, undefined)).toBe(false);
    expect(isChosenWholeDebt(10n, 0n)).toBe(false);
  });
});

describe('checkRepayAtSend', () => {
  it('repays a part of the debt exactly as the form showed it', () => {
    expect(checkRepayAtSend(part)).toEqual({
      repay: {
        amount: { kind: 'assets', assets: 3n * ETHER },
        budget: 3n * ETHER,
      },
    });
  });

  it('repays the whole debt by its shares, with room for the interest', () => {
    expect(checkRepayAtSend(whole)).toEqual({
      repay: {
        amount: { kind: 'all', shares: 9_000_000n },
        // a tenth of a percent over the debt
        budget: 10n * ETHER + ETHER / 100n + 1n,
      },
    });
  });

  it('sizes the budget by the debt of now, within the interest of the chosen one', () => {
    // the room is a tenth of a percent and one wei
    const edge = 10n * ETHER + ETHER / 100n + 1n;

    expect(checkRepayAtSend({ ...whole, debt: edge })).toEqual({
      repay: {
        amount: { kind: 'all', shares: 9_000_000n },
        budget: edge + edge / 1000n + 1n,
      },
    });
  });

  it('refuses the whole debt when it grew by more than its interest', () => {
    const edge = 10n * ETHER + ETHER / 100n + 1n;

    expect(checkRepayAtSend({ ...whole, debt: edge + 1n })).toEqual({
      refusal: DEBT_CHANGED,
    });
    expect(checkRepayAtSend({ ...whole, debt: 100n * ETHER })).toEqual({
      refusal: DEBT_CHANGED,
    });
  });

  it('repays the whole debt that fell since it was chosen', () => {
    expect(checkRepayAtSend({ ...whole, debt: 4n * ETHER })).toEqual({
      repay: {
        amount: { kind: 'all', shares: 9_000_000n },
        budget: 4n * ETHER + (4n * ETHER) / 1000n + 1n,
      },
    });
  });

  it('repays the whole debt for the amount written as the page shows it', () => {
    const debt = 10n * ETHER + 12_345n;
    const { repay } = checkRepayAtSend({
      ...whole,
      chosenWholeDebt: debt,
      debt,
    });

    expect(repay?.amount).toEqual({ kind: 'all', shares: 9_000_000n });
  });

  it('takes an allowance that still covers the debt with its interest as the budget', () => {
    const debt = 10n * ETHER;
    const padded = debt + debt / 1000n + 1n;
    const budgetOf = (allowance: bigint) =>
      checkRepayAtSend({ ...whole, allowance }).repay?.budget;
    const left = debt + debt / 2000n + 1n;
    expect(budgetOf(left)).toBe(left);
    // too little of the interest room is left
    expect(budgetOf(left - 1n)).toBe(padded);
    expect(budgetOf(0n)).toBe(padded);
    // a larger allowance does not raise the budget
    expect(budgetOf(100n * ETHER)).toBe(padded);
  });

  it('keeps the budget within the balance less the gas', () => {
    const { repay } = checkRepayAtSend({
      ...whole,
      balance: 10n * ETHER + ETHER / 1000n,
      gasReserve: ETHER / 2000n,
    });

    expect(repay?.budget).toBe(10n * ETHER + ETHER / 2000n);
  });

  it('refuses the whole debt the balance less the gas does not cover', () => {
    expect(
      checkRepayAtSend({ ...whole, balance: 10n * ETHER, gasReserve: 1n }),
    ).toEqual({ refusal: BALANCE_TOO_LOW });
    expect(checkRepayAtSend({ ...whole, balance: 0n })).toEqual({
      refusal: BALANCE_TOO_LOW,
    });
  });

  it('does not size the whole debt while the gas is not priced', () => {
    expect(checkRepayAtSend({ ...whole, gasReserve: undefined })).toEqual({
      refusal: GAS_NOT_PRICED,
    });
  });

  it('repays a part while the gas is not priced', () => {
    expect(
      checkRepayAtSend({ ...part, gasReserve: undefined }).repay?.budget,
    ).toBe(3n * ETHER);
  });

  it('refuses a part the balance less the gas no longer covers', () => {
    expect(
      checkRepayAtSend({ ...part, balance: 3n * ETHER, gasReserve: 1n }),
    ).toEqual({ refusal: BALANCE_CHANGED });
    expect(checkRepayAtSend({ ...part, balance: 3n * ETHER })).toEqual({
      repay: {
        amount: { kind: 'assets', assets: 3n * ETHER },
        budget: 3n * ETHER,
      },
    });
  });

  it('refuses a part that is more than the debt of now', () => {
    expect(checkRepayAtSend({ ...part, debt: 2n * ETHER })).toEqual({
      refusal: DEBT_CHANGED,
    });
  });

  it('refuses when there is no debt', () => {
    expect(checkRepayAtSend({ ...part, debt: 0n })).toEqual({
      refusal: NOTHING_TO_REPAY,
    });
    expect(checkRepayAtSend({ ...part, borrowShares: 0n })).toEqual({
      refusal: NOTHING_TO_REPAY,
    });
  });

  it('refuses when the position or the balance is not read', () => {
    expect(checkRepayAtSend({ ...part, debt: undefined })).toEqual({
      refusal: LEND_POSITION_UNAVAILABLE,
    });
    expect(checkRepayAtSend({ ...part, balance: undefined })).toEqual({
      refusal: LEND_POSITION_UNAVAILABLE,
    });
  });

  it('names a market that stopped taking repays', () => {
    expect(checkRepayAtSend({ ...part, isPaused: true })).toEqual({
      refusal: LEND_MARKET_PAUSED,
    });
  });
});
