import { LEND_MARKET_FROZEN } from '../consts';
import {
  EXCEEDS_AVAILABLE,
  LIMIT_CHANGED,
  checkWithdrawal,
  getCollateralToSend,
  type CheckedWithdrawal,
} from '../manage-collateral/withdraw/withdraw-rules';
import { getComparedMax, getFollowedMaxDown } from '../utils/followed-max';
import { DEBT_CHANGED, isChosenWholeDebt } from './repay-rules';

import type { CollateralWithdrawLimit, StEthRate } from 'modules/lend';

export const REPAY_DEBT_FIRST = 'Repay your debt first';

type DebtAfterRepayArgs = {
  /** the repay of the form; none when only collateral is withdrawn */
  amount: bigint | null;
  /** the debt the user chose to repay whole; none for a part of the debt */
  chosenWholeDebt: bigint | null | undefined;
  /** undefined when the position is not read */
  debt: bigint | undefined;
};

/**
 * The debt the repay of the form leaves, which the collateral withdrawal is
 * judged against. An amount over the debt is not a repay, so the debt
 * stays. Undefined when the position is not read.
 */
export const getDebtAfterRepay = ({
  amount,
  chosenWholeDebt,
  debt,
}: DebtAfterRepayArgs) => {
  if (debt === undefined || !amount || amount > debt) return debt;
  return isChosenWholeDebt(chosenWholeDebt, debt) ? 0n : debt - amount;
};

type RepayCollateralArgs = {
  /** the collateral amount of the form, in its token */
  collateralAmount: bigint;
  isStEth: boolean;
  stEthRate: StEthRate | undefined;
  /** what the position lets out with the debt the repay leaves */
  limit: CollateralWithdrawLimit;
  debtAfter: bigint;
  isFrozen: boolean;
};

/**
 * Checks the collateral withdrawal that goes with a repay: the collateral
 * it takes, or why the market refuses it. The rules are those of a
 * withdrawal alone, against the debt the repay leaves.
 */
export const checkRepayCollateral = ({
  collateralAmount,
  isStEth,
  stEthRate,
  limit,
  debtAfter,
  isFrozen,
}: RepayCollateralArgs): CheckedWithdrawal => {
  // a freeze holds the collateral only while debt is left
  if (isFrozen && debtAfter > 0n) return { refusal: LEND_MARKET_FROZEN };
  const checked = checkWithdrawal({
    amount: collateralAmount,
    isStEth,
    stEthRate,
    limit,
  });
  // nothing can leave while the debt holds all of the collateral
  return checked.refusal === EXCEEDS_AVAILABLE && !limit.max && debtAfter > 0n
    ? { refusal: REPAY_DEBT_FIRST }
    : checked;
};

type CollateralAtSendArgs = {
  /** the collateral the form showed for its amount */
  shownCollateral: bigint;
  isStEth: boolean;
  /** the debt the repay of this transaction leaves, by the position of now */
  debtAfter: bigint;
  /** what the position lets out with that debt; undefined when not known */
  limit: CollateralWithdrawLimit | undefined;
  isFrozen: boolean;
};

/**
 * The collateral the transaction takes after its repay, by the state right
 * before it: what the form showed, never more. A limit that moved a little
 * under it gives the whole limit; one that moved further is refused.
 */
export const checkCollateralAtSend = ({
  shownCollateral,
  isStEth,
  debtAfter,
  limit,
  isFrozen,
}: CollateralAtSendArgs): CheckedWithdrawal => {
  if (isFrozen && debtAfter > 0n) return { refusal: LEND_MARKET_FROZEN };
  if (!limit) return { refusal: LIMIT_CHANGED };
  return getCollateralToSend({ shownCollateral, isStEth, limit });
};

type DebtLeftAtCallArgs = {
  /** the repay the built transaction carries */
  amount: bigint;
  isWholeDebt: boolean;
  /** the position right before the call; undefined when it is not read */
  debt: bigint | undefined;
};

/**
 * The debt the built transaction leaves, by the position right before its
 * call. A debt under a repay of a part of it is another debt: the
 * transaction was built for the one before.
 */
export const getDebtLeftAtCall = ({
  amount,
  isWholeDebt,
  debt,
}: DebtLeftAtCallArgs):
  | { debtLeft: bigint; refusal?: undefined }
  | { debtLeft?: undefined; refusal: string } => {
  if (debt === undefined) return { refusal: DEBT_CHANGED };
  if (isWholeDebt) return { debtLeft: 0n };
  return debt < amount
    ? { refusal: DEBT_CHANGED }
    : { debtLeft: debt - amount };
};

/** the maximum the collateral amount is compared with, and what it was read for */
export type FollowedCollateralMax = {
  /** the account, the amounts and the token the maximum belongs to */
  key: string;
  max: bigint | undefined;
};

type FollowCollateralMaxArgs = {
  previous: FollowedCollateralMax;
  key: string;
  amount: bigint | null;
  /** undefined when it is not known, or the repay of the form is not valid */
  max: bigint | undefined;
};

/**
 * The collateral amount after its maximum moved while the form stayed as it
 * was: the debt grows with every block and lowers it. An amount that was
 * the whole maximum follows it down. An edit of the form moves no amount:
 * its checks report an amount over the new maximum. Nothing is cleared.
 */
export const followCollateralMax = ({
  previous,
  key,
  amount,
  max,
}: FollowCollateralMaxArgs): {
  next: FollowedCollateralMax;
  amount?: bigint;
} => {
  if (previous.key !== key) return { next: { key, max } };
  const compared = { amount, previousMax: previous.max, nextMax: max };
  return {
    next: { key, max: getComparedMax(compared) },
    amount: getFollowedMaxDown(compared) || undefined,
  };
};
