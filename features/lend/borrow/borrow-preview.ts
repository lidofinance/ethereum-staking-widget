import { getHealthLevel, ltvWad, type HealthLevel } from 'modules/lend';

import { getBorrowLimit, type BorrowLimit } from './borrow-rules';

type BorrowPreviewArgs = {
  amount: bigint | null;
  /** the position; undefined values are not read yet */
  debt: bigint | undefined;
  /** what the active collateral backs on top of the debt */
  room: bigint | undefined;
  /** the value of the active collateral in the loan token */
  activeValue: bigint | undefined;
  activeCollateral: bigint | undefined;
  /** the market; undefined values are not read yet */
  liquidity: bigint | undefined;
  minActivation: bigint | undefined;
  /** the LTV at which the position can be liquidated */
  lltv: bigint;
};

/** why an amount over the limit is over it */
export type BorrowOverReason = 'liquidity' | 'capacity' | 'belowActivation';

export type BorrowPreview = {
  /** undefined until the position and the market are read */
  limit: BorrowLimit | undefined;
  /** set for an amount over the limit */
  overReason: BorrowOverReason | undefined;
  /** the market sets the limit, and the amount is at it or over it */
  isHeldByLiquidity: boolean;
  /** nothing can be borrowed until more collateral is active */
  isHeldByActivation: boolean;
  ltvNow: bigint | undefined;
  healthLevelNow: HealthLevel | undefined;
  /** undefined without an amount within the limit */
  debtAfter: bigint | undefined;
  ltvAfter: bigint | undefined;
  healthLevelAfter: HealthLevel | undefined;
  /**
   * Where the slider stands: an amount over the limit stays at the limit.
   * Undefined when the LTV is not known.
   */
  sliderLtv: bigint | undefined;
};

/**
 * What the form shows for its amount: the limit, the debt and the LTV now
 * and after the loan. The LTV is against the active collateral, which is
 * what a loan is given against, so the maximum loan reads as the max LTV.
 * An amount over the limit is not a loan, so it changes neither.
 */
export const getBorrowPreview = ({
  amount,
  debt,
  room,
  activeValue,
  activeCollateral,
  liquidity,
  minActivation,
  lltv,
}: BorrowPreviewArgs): BorrowPreview => {
  const limit =
    room === undefined || liquidity === undefined
      ? undefined
      : getBorrowLimit({ room, liquidity });
  const isOver = !!amount && !!limit && amount > limit.max;
  const isBelowActivation =
    activeCollateral !== undefined &&
    minActivation !== undefined &&
    activeCollateral < minActivation;
  const overReason = !isOver
    ? undefined
    : limit.isLiquidityLimited
      ? 'liquidity'
      : isBelowActivation
        ? 'belowActivation'
        : 'capacity';

  const hasLoan = !!amount && !!limit && !isOver && debt !== undefined;
  const debtAfter = hasLoan ? debt + amount : undefined;
  const ltvNow = ltvWad(debt, activeValue);
  const ltvAfter =
    debtAfter === undefined ? undefined : ltvWad(debtAfter, activeValue);

  return {
    limit,
    overReason,
    isHeldByLiquidity:
      !!amount && !!limit?.isLiquidityLimited && amount >= limit.max,
    isHeldByActivation:
      isBelowActivation && !!limit && !limit.isLiquidityLimited && !limit.max,
    ltvNow,
    healthLevelNow: getHealthLevel(debt, activeValue, lltv),
    debtAfter,
    ltvAfter,
    healthLevelAfter:
      debtAfter === undefined
        ? undefined
        : getHealthLevel(debtAfter, activeValue, lltv),
    sliderLtv:
      isOver && debt !== undefined
        ? ltvWad(debt + limit.max, activeValue)
        : (ltvAfter ?? ltvNow),
  };
};
