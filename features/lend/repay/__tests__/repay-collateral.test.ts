import { LEND_MARKET_FROZEN } from '../../consts';
import {
  BELOW_MIN_WITHDRAWAL,
  EXCEEDS_AVAILABLE,
  LIMIT_CHANGED,
} from '../../manage-collateral/withdraw/withdraw-rules';
import {
  REPAY_DEBT_FIRST,
  checkCollateralAtSend,
  followCollateralMax,
  getDebtLeftAtCall,
  checkRepayCollateral,
  getDebtAfterRepay,
} from '../repay-collateral';
import { DEBT_CHANGED } from '../repay-rules';

const ETHER = 10n ** 18n;

describe('getDebtAfterRepay', () => {
  const debt = 40n * ETHER + 12_345n;

  it('is the debt less a part', () => {
    expect(
      getDebtAfterRepay({ amount: 10n * ETHER, chosenWholeDebt: null, debt }),
    ).toBe(30n * ETHER + 12_345n);
  });

  it('is none for the debt chosen whole', () => {
    expect(
      getDebtAfterRepay({ amount: 40n * ETHER, chosenWholeDebt: debt, debt }),
    ).toBe(0n);
  });

  it('is the debt as it is without a repay, or for an amount over it', () => {
    expect(
      getDebtAfterRepay({ amount: null, chosenWholeDebt: null, debt }),
    ).toBe(debt);
    expect(
      getDebtAfterRepay({ amount: 50n * ETHER, chosenWholeDebt: null, debt }),
    ).toBe(debt);
  });

  it('is not known until the position is read', () => {
    expect(
      getDebtAfterRepay({
        amount: ETHER,
        chosenWholeDebt: null,
        debt: undefined,
      }),
    ).toBeUndefined();
  });
});

describe('checkRepayCollateral', () => {
  const limit = { min: 2n * ETHER, max: 8n * ETHER, clearsInactive: true };
  const args = {
    collateralAmount: 5n * ETHER,
    isStEth: false,
    stEthRate: undefined,
    limit,
    debtAfter: 10n * ETHER,
    isFrozen: false,
  };

  it('takes a withdrawal within the limit of the debt that is left', () => {
    expect(checkRepayCollateral(args)).toEqual({ collateral: 5n * ETHER });
  });

  it('applies the rules of a withdrawal alone', () => {
    expect(
      checkRepayCollateral({ ...args, collateralAmount: 9n * ETHER }),
    ).toEqual({ refusal: EXCEEDS_AVAILABLE });
    expect(checkRepayCollateral({ ...args, collateralAmount: ETHER })).toEqual({
      refusal: BELOW_MIN_WITHDRAWAL,
    });
  });

  it('asks to repay first when the debt holds all of the collateral', () => {
    expect(
      checkRepayCollateral({
        ...args,
        limit: { min: 0n, max: 0n, clearsInactive: false },
      }),
    ).toEqual({ refusal: REPAY_DEBT_FIRST });
  });

  it('holds the collateral of a frozen market only while debt is left', () => {
    expect(checkRepayCollateral({ ...args, isFrozen: true })).toEqual({
      refusal: LEND_MARKET_FROZEN,
    });
    expect(
      checkRepayCollateral({ ...args, isFrozen: true, debtAfter: 0n }),
    ).toEqual({ collateral: 5n * ETHER });
  });
});

describe('checkCollateralAtSend', () => {
  const limit = { min: 0n, max: 8n * ETHER, clearsInactive: false };
  const args = {
    shownCollateral: 5n * ETHER,
    isStEth: false,
    debtAfter: 10n * ETHER,
    limit,
    isFrozen: false,
  };

  it('takes what the form showed, however the limit grew', () => {
    expect(checkCollateralAtSend(args)).toEqual({ collateral: 5n * ETHER });
    expect(
      checkCollateralAtSend({ ...args, limit: { ...limit, max: 80n * ETHER } }),
    ).toEqual({ collateral: 5n * ETHER });
  });

  it('takes the whole limit when it moved a little under the amount', () => {
    const max = 5n * ETHER - 1000n;

    expect(
      checkCollateralAtSend({ ...args, limit: { ...limit, max } }),
    ).toEqual({ collateral: max });
  });

  it('refuses when the limit moved further, or is not known', () => {
    expect(
      checkCollateralAtSend({ ...args, limit: { ...limit, max: 4n * ETHER } }),
    ).toEqual({ refusal: LIMIT_CHANGED });
    expect(checkCollateralAtSend({ ...args, limit: undefined })).toEqual({
      refusal: LIMIT_CHANGED,
    });
  });

  it('holds the collateral of a frozen market only while debt is left', () => {
    expect(checkCollateralAtSend({ ...args, isFrozen: true })).toEqual({
      refusal: LEND_MARKET_FROZEN,
    });
    expect(
      checkCollateralAtSend({ ...args, isFrozen: true, debtAfter: 0n }),
    ).toEqual({ collateral: 5n * ETHER });
  });
});

describe('followCollateralMax', () => {
  const previous = { key: 'wstETH:5', max: 8n * ETHER };

  it('brings an amount at the maximum down with it', () => {
    const max = 8n * ETHER - 1000n;

    expect(
      followCollateralMax({
        previous,
        key: previous.key,
        amount: 8n * ETHER,
        max,
      }),
    ).toEqual({ next: { key: previous.key, max }, amount: max });
  });

  it('leaves an amount under the maximum as it is', () => {
    const max = 7n * ETHER;

    expect(
      followCollateralMax({
        previous,
        key: previous.key,
        amount: 7n * ETHER + 1n,
        max,
      }),
    ).toEqual({ next: { key: previous.key, max }, amount: undefined });
  });

  it('does not raise an amount with the maximum', () => {
    const step = followCollateralMax({
      previous,
      key: previous.key,
      amount: 8n * ETHER,
      max: 9n * ETHER,
    });

    // the amount still stands at the maximum it was set against
    expect(step).toEqual({ next: previous, amount: undefined });
  });

  it('moves no amount when the form changed', () => {
    expect(
      followCollateralMax({
        previous,
        key: 'wstETH:1',
        amount: 8n * ETHER,
        max: 2n * ETHER,
      }),
    ).toEqual({ next: { key: 'wstETH:1', max: 2n * ETHER } });
  });

  it('keeps the amount while the maximum is not known', () => {
    expect(
      followCollateralMax({
        previous,
        key: previous.key,
        amount: 8n * ETHER,
        max: undefined,
      }),
    ).toEqual({ next: previous, amount: undefined });
  });

  it('does not clear an amount when the maximum falls to zero', () => {
    expect(
      followCollateralMax({
        previous,
        key: previous.key,
        amount: 8n * ETHER,
        max: 0n,
      }).amount,
    ).toBeUndefined();
  });
});

describe('getDebtLeftAtCall', () => {
  it('is nothing for a repay of the whole debt', () => {
    expect(
      getDebtLeftAtCall({ amount: 5n, isWholeDebt: true, debt: 7n }),
    ).toEqual({ debtLeft: 0n });
  });

  it('is the debt less a repay of a part of it', () => {
    expect(
      getDebtLeftAtCall({ amount: 5n, isWholeDebt: false, debt: 7n }),
    ).toEqual({ debtLeft: 2n });
    expect(
      getDebtLeftAtCall({ amount: 7n, isWholeDebt: false, debt: 7n }),
    ).toEqual({ debtLeft: 0n });
  });

  it('refuses a debt that fell under the repay, or is not read', () => {
    expect(
      getDebtLeftAtCall({ amount: 5n, isWholeDebt: false, debt: 4n }).refusal,
    ).toBe(DEBT_CHANGED);
    expect(
      getDebtLeftAtCall({ amount: 5n, isWholeDebt: false, debt: undefined })
        .refusal,
    ).toBe(DEBT_CHANGED);
  });
});
