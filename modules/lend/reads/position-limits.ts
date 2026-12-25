import {
  borrowCapacity,
  collateralValueInLoan,
  collateralWithdrawLimit,
  healthFactorHundredths,
  ltvWad,
  remainingBorrow,
  type CollateralWithdrawLimit,
} from '../math';

import type { LendMarketSnapshot } from './market';

export type LendCollateralBuckets = {
  active: bigint;
  activating: bigint;
  dust: bigint;
  unlockTime: bigint;
};

type GetPositionLimitsArgs = {
  collateral: bigint;
  // undefined when the controller could not report the position
  buckets: LendCollateralBuckets | undefined;
  debt: bigint | undefined;
};

/**
 * The collateral the position lets out with a given debt: its present one,
 * or the one a repay leaves. Undefined when it is not known: a debt without
 * the oracle price, or parts the controller did not report.
 */
export const getCollateralWithdrawLimit = (
  { price, market, activation, blockTimestamp }: LendMarketSnapshot,
  { collateral, buckets, debt }: GetPositionLimitsArgs,
): CollateralWithdrawLimit | undefined => {
  const { minActivationAmount, activatingLockDuration } = activation;
  // `unlockTime` is not earlier than the lock start, so this cannot end the lock early
  const isLockOver =
    activatingLockDuration === 0 ||
    (!!buckets &&
      blockTimestamp >= buckets.unlockTime + BigInt(activatingLockDuration));
  // without the oracle price only a position without debt has a known limit
  if (debt !== 0n && price === undefined) return undefined;
  if (buckets && debt !== undefined)
    return collateralWithdrawLimit(
      { ...buckets, debt },
      market,
      price,
      minActivationAmount,
      isLockOver ? 'unlocked' : 'unknown',
    );
  return debt === 0n && isLockOver
    ? { min: collateral, max: collateral, clearsInactive: true }
    : undefined;
};

/** what the position can borrow and withdraw, and how close it is to liquidation */
export const getPositionLimits = (
  snapshot: LendMarketSnapshot,
  { collateral, buckets, debt }: GetPositionLimitsArgs,
) => {
  const { price, isPaused, isFrozen, market, maxLtv, activation } = snapshot;
  const { minActivationAmount } = activation;
  const totalValue = price && collateralValueInLoan(collateral, price);
  const activeValue =
    price && buckets ? collateralValueInLoan(buckets.active, price) : undefined;

  // what the active collateral backs on top of the debt, up to the max LTV
  const borrowRoom =
    buckets && activeValue !== undefined && debt !== undefined
      ? remainingBorrow(
          borrowCapacity(buckets.active, activeValue, minActivationAmount),
          maxLtv,
          debt,
        )
      : undefined;

  const withdrawLimit = getCollateralWithdrawLimit(snapshot, {
    collateral,
    buckets,
    debt,
  });
  // a freeze blocks a withdrawal only while there is debt
  const canWithdrawCollateral = !isPaused && (!isFrozen || debt === 0n);

  return {
    totalValue,
    activeValue,
    // what the collateral backs, whether the market lends it now or not
    borrowRoom,
    // what the position lets out, whether the market lets it out now or not
    withdrawLimit,
    canWithdrawCollateral,
    currentLtv: ltvWad(debt, totalValue),
    activeLtv: ltvWad(debt, activeValue),
    healthFactorHundredths:
      totalValue !== undefined && debt !== undefined
        ? healthFactorHundredths(totalValue, market.lltv, debt)
        : undefined,
  };
};
