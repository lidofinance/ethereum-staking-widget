import { WAD } from 'modules/lend';

import { getRepayPreview } from '../repay-preview';

const ETHER = 10n ** 18n;
const debt = 40n * ETHER + 12_345n;
const args = {
  amount: 10n * ETHER,
  chosenWholeDebt: null,
  debt,
  collateralValue: 100n * ETHER,
  payable: 100n * ETHER,
  lltv: (WAD * 9n) / 10n,
};

describe('getRepayPreview', () => {
  it('takes the repay off the debt and projects the LTV', () => {
    const preview = getRepayPreview(args);

    expect(preview.ltvNow).toBe(
      (debt * WAD + 100n * ETHER - 1n) / (100n * ETHER),
    );
    expect(preview.debtAfter).toBe(30n * ETHER + 12_345n);
    expect(preview.healthLevelAfter).toBe('safe');
  });

  it('leaves no debt for the debt chosen whole, typed exactly or as written', () => {
    for (const amount of [debt, 40n * ETHER]) {
      const preview = getRepayPreview({
        ...args,
        amount,
        chosenWholeDebt: debt,
      });

      expect(preview.debtAfter).toBe(0n);
      expect(preview.ltvAfter).toBe(0n);
    }
  });

  it('keeps the choice while the debt grows by its interest', () => {
    const preview = getRepayPreview({
      ...args,
      amount: 40n * ETHER,
      chosenWholeDebt: debt,
      debt: debt + debt / 2000n,
    });

    expect(preview.debtAfter).toBe(0n);
  });

  it('leaves the rest when the debt grew out of the choice', () => {
    const grown = 2n * debt;
    const preview = getRepayPreview({
      ...args,
      amount: 40n * ETHER,
      chosenWholeDebt: debt,
      debt: grown,
    });

    expect(preview.debtAfter).toBe(grown - 40n * ETHER);
  });

  it('leaves the rest without a choice', () => {
    expect(getRepayPreview({ ...args, amount: 40n * ETHER }).debtAfter).toBe(
      12_345n,
    );
  });

  it('shows the position as it is for an empty amount or one over the debt', () => {
    expect(
      getRepayPreview({ ...args, amount: null }).debtAfter,
    ).toBeUndefined();
    const over = getRepayPreview({ ...args, amount: 41n * ETHER });

    expect(over.debtAfter).toBeUndefined();
    expect(over.ltvAfter).toBeUndefined();
  });

  it('shows the position as it is for an amount the wallet cannot spend', () => {
    const preview = getRepayPreview({ ...args, payable: 10n * ETHER - 1n });

    expect(preview.debtAfter).toBeUndefined();
    expect(preview.ltvAfter).toBeUndefined();
  });

  it('has nothing to show until the position is read', () => {
    const preview = getRepayPreview({
      ...args,
      debt: undefined,
      collateralValue: undefined,
    });

    expect(preview.ltvNow).toBeUndefined();
    expect(preview.debtAfter).toBeUndefined();
  });
});
