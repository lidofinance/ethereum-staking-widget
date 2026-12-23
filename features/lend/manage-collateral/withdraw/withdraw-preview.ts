import {
  collateralValueInLoan,
  getHealthLevel,
  ltvWad,
  minActivationBindsWithdrawal,
  stEthToWstEth,
  type CollateralWithdrawLimit,
  type HealthLevel,
  type MarketLltv,
  type StEthRate,
} from 'modules/lend';

import {
  getCollateralInToken,
  getWithdrawBreakdown,
  getWithdrawTokenRange,
  type BreakdownValue,
  type WithdrawBreakdown,
} from './withdraw-amounts';
import {
  checkWithdrawal,
  getWithdrawLockReason,
  type WithdrawLockReason,
} from './withdraw-rules';

import type { SupplyBuckets } from '../supply/supply-amounts';

type WithdrawPreviewArgs = {
  amount: bigint | null;
  isStEth: boolean;
  stEthRate: StEthRate | undefined;
  /** the position; undefined values are not read yet */
  collateral: bigint | undefined;
  debt: bigint | undefined;
  buckets: SupplyBuckets | undefined;
  limit: CollateralWithdrawLimit | undefined;
  /** the market; undefined values are not read yet */
  price: bigint | undefined;
  market: MarketLltv;
  minActivation: bigint | undefined;
};

export type WithdrawPreview = {
  /** the collateral the typed amount is, whatever the limit: for its value */
  typedCollateral: bigint | undefined;
  /** the amount is outside of what the position lets out */
  isOutOfRange: boolean;
  /** what holds the whole collateral; none when some of it can leave */
  lockReason: WithdrawLockReason | undefined;
  ltvNow: bigint | undefined;
  healthLevelNow: HealthLevel | undefined;
  /** undefined without a valid amount */
  collateralAfter: bigint | undefined;
  ltvAfter: bigint | undefined;
  healthLevelAfter: HealthLevel | undefined;
  /** the parts of the collateral in the form token */
  breakdown: WithdrawBreakdown | undefined;
  /**
   * The active collateral that has to stay while there is debt, in the form
   * token. Set when the minimum for a loan asks for more than the debt.
   */
  activeFloor: bigint | undefined;
};

/**
 * What the form shows for its amount: the collateral and the LTV now and
 * after the withdrawal, the collateral by its parts, and why nothing can
 * leave. An amount the market refuses is not a withdrawal, so it changes
 * none of them.
 */
export const getWithdrawPreview = ({
  amount,
  isStEth,
  stEthRate,
  collateral,
  debt,
  buckets,
  limit,
  price,
  market,
  minActivation,
}: WithdrawPreviewArgs): WithdrawPreview => {
  const range = limit && getWithdrawTokenRange({ isStEth, stEthRate, limit });
  const checked =
    amount && limit
      ? checkWithdrawal({ amount, isStEth, stEthRate, limit })
      : undefined;
  const withdrawnCollateral = checked?.collateral;

  const valueOf = (collateralAmount: bigint | undefined) =>
    price && collateralAmount !== undefined
      ? collateralValueInLoan(collateralAmount, price)
      : undefined;
  const collateralAfter =
    withdrawnCollateral === undefined || collateral === undefined
      ? undefined
      : collateral > withdrawnCollateral
        ? collateral - withdrawnCollateral
        : 0n;
  const valueNow = valueOf(collateral);
  const valueAfter = valueOf(collateralAfter);
  const hasAfter = collateralAfter !== undefined;

  const inToken = (collateralAmount: bigint) =>
    getCollateralInToken({ isStEth, stEthRate, collateral: collateralAmount });
  const valueInToken = (value: BreakdownValue | undefined) => {
    if (!value) return undefined;
    const before = inToken(value.before);
    if (before === undefined) return undefined;
    const after = value.after === undefined ? undefined : inToken(value.after);
    return after === undefined ? { before } : { before, after };
  };
  const parts =
    buckets && limit
      ? getWithdrawBreakdown({ buckets, limit, withdrawnCollateral })
      : undefined;
  const active = valueInToken(parts?.active);
  const locked = valueInToken(parts?.locked);
  const withdrawable = valueInToken(parts?.withdrawable);

  return {
    typedCollateral:
      amount && isStEth
        ? stEthRate && stEthToWstEth(amount, stEthRate)
        : (amount ?? undefined),
    isOutOfRange:
      !!amount &&
      !!range &&
      (amount > range.max || (!!checked && checked.collateral === undefined)),
    lockReason:
      minActivation === undefined
        ? undefined
        : getWithdrawLockReason({
            limit,
            buckets,
            debt,
            price,
            market,
            minActivation,
          }),
    ltvNow: ltvWad(debt, valueNow),
    healthLevelNow: getHealthLevel(debt, valueNow, market.lltv),
    collateralAfter,
    ltvAfter: hasAfter ? ltvWad(debt, valueAfter) : undefined,
    healthLevelAfter: hasAfter
      ? getHealthLevel(debt, valueAfter, market.lltv)
      : undefined,
    breakdown:
      parts && active && locked && withdrawable
        ? {
            maturing: valueInToken(parts.maturing),
            nonMaturing: valueInToken(parts.nonMaturing),
            active,
            locked,
            withdrawable,
          }
        : undefined,
    activeFloor:
      minActivation !== undefined &&
      debt !== undefined &&
      minActivationBindsWithdrawal(debt, market, price, minActivation)
        ? inToken(minActivation)
        : undefined,
  };
};
