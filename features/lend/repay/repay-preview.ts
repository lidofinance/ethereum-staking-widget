import { getHealthLevel, ltvWad, type HealthLevel } from 'modules/lend';

import { isChosenWholeDebt } from './repay-rules';

type RepayPreviewArgs = {
  amount: bigint | null;
  /** the debt the user chose to repay whole; none for a part of the debt */
  chosenWholeDebt: bigint | null;
  /** the position; undefined values are not read yet */
  debt: bigint | undefined;
  /** the value of the whole collateral in the loan token */
  collateralValue: bigint | undefined;
  /** what the wallet can spend on the repay; undefined when it is not read */
  payable: bigint | undefined;
  /** the LTV at which the position can be liquidated */
  lltv: bigint;
};

export type RepayPreview = {
  ltvNow: bigint | undefined;
  healthLevelNow: HealthLevel | undefined;
  /** undefined without an amount the wallet has and the debt takes */
  debtAfter: bigint | undefined;
  ltvAfter: bigint | undefined;
  healthLevelAfter: HealthLevel | undefined;
};

/**
 * What the form shows for its amount: the debt and the LTV now and after
 * the repay. The LTV is against the whole collateral, as the position
 * shows it. An amount over the debt or over what the wallet can spend is
 * not a repay, so it changes neither.
 */
export const getRepayPreview = ({
  amount,
  chosenWholeDebt,
  debt,
  collateralValue,
  payable,
  lltv,
}: RepayPreviewArgs): RepayPreview => {
  const isRepayable =
    !!amount &&
    debt !== undefined &&
    amount <= debt &&
    (payable === undefined || amount <= payable);
  const debtAfter = !isRepayable
    ? undefined
    : isChosenWholeDebt(chosenWholeDebt, debt)
      ? 0n
      : debt - amount;

  return {
    ltvNow: ltvWad(debt, collateralValue),
    healthLevelNow: getHealthLevel(debt, collateralValue, lltv),
    debtAfter,
    ltvAfter:
      debtAfter === undefined ? undefined : ltvWad(debtAfter, collateralValue),
    healthLevelAfter:
      debtAfter === undefined
        ? undefined
        : getHealthLevel(debtAfter, collateralValue, lltv),
  };
};
