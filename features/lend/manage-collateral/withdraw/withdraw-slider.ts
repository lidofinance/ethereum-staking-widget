import { roundAmountUp } from '../../utils/round-amount';

import type { WithdrawRange } from './withdraw-amounts';

/** the steps of the slider, from the minimum to the maximum */
export const SLIDER_STEPS = 1000;

/** the digits a token amount is shown with */
export const SHOWN_AMOUNT_DIGITS = 4;

/** where the amount is between the minimum and the maximum, in steps */
export const getSliderPosition = (
  amount: bigint | null,
  { min, max }: WithdrawRange,
) => {
  if (!amount || max === 0n) return 0;
  if (amount >= max) return SLIDER_STEPS;
  if (amount <= min) return 0;
  return Number(((amount - min) * BigInt(SLIDER_STEPS)) / (max - min));
};

/**
 * The amount for a position of the slider. The ends are exact: the start
 * is the minimum, or no amount without one, and the end is the maximum.
 * In between it is rounded up to the shown digits while a step is wider
 * than them, and never passes the maximum.
 */
export const getSliderAmount = (
  position: number,
  { min, max }: WithdrawRange,
  decimals: number,
): bigint | null => {
  if (max === 0n || position <= 0) return min > 0n && min < max ? min : null;
  if (position >= SLIDER_STEPS || max <= min) return max;
  const amount =
    min + ((max - min) * BigInt(Math.round(position))) / BigInt(SLIDER_STEPS);
  // on a range narrower than the shown digits every step would round to
  // the same amount
  const shownUnit = 10n ** BigInt(Math.max(decimals - SHOWN_AMOUNT_DIGITS, 0));
  if ((max - min) / BigInt(SLIDER_STEPS) < shownUnit) return amount;
  const rounded = roundAmountUp(amount, decimals, SHOWN_AMOUNT_DIGITS);
  return rounded > max ? max : rounded;
};
