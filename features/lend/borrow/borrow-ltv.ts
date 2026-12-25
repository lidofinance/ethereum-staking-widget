import { WAD } from 'modules/lend';

/** the steps of the LTV slider: hundredths of a percent */
const LTV_STEP = WAD / 10_000n;

/** the digits an amount set by the slider keeps */
const SLIDER_AMOUNT_DIGITS = 4;

/** a tenth of a percent: what one press of an arrow key moves the slider by */
export const LTV_SLIDER_STEP = 10;

/** an LTV in the steps of the slider, rounded down */
export const toLtvSteps = (ltv: bigint) => Number(ltv / LTV_STEP);

/**
 * The LTV for a value of the slider. The slider stops at the last whole
 * step under its maximum, which stands for the maximum itself.
 */
export const getSliderLtvSteps = (value: number, maxSteps: number) =>
  value >= Math.floor(maxSteps / LTV_SLIDER_STEP) * LTV_SLIDER_STEP
    ? maxSteps
    : value;

type BorrowForLtvArgs = {
  /** the LTV the slider is set to, in its steps */
  ltvSteps: number;
  /** the value of the collateral the loan is given against, in the loan token */
  collateralValue: bigint;
  debt: bigint;
  /** the most the account can borrow now */
  max: bigint;
  decimals: number;
};

/**
 * The loan that brings the position to the LTV of the slider. The slider
 * shows the LTV with the debt, so the loan is what it needs on top of the
 * debt: none at or under the present LTV, the maximum at or over what can
 * be borrowed. In between it is cut to the shown digits.
 */
export const getBorrowForLtv = ({
  ltvSteps,
  collateralValue,
  debt,
  max,
  decimals,
}: BorrowForLtvArgs): bigint | null => {
  const targetDebt =
    (collateralValue * BigInt(Math.max(Math.round(ltvSteps), 0)) * LTV_STEP) /
    WAD;
  if (targetDebt <= debt || max === 0n) return null;
  const amount = targetDebt - debt;
  if (amount >= max) return max;
  const shownUnit = 10n ** BigInt(Math.max(decimals - SLIDER_AMOUNT_DIGITS, 0));
  // an amount under the shown digits stays as it is: cut, it would be none
  return amount < shownUnit ? amount : amount - (amount % shownUnit);
};
