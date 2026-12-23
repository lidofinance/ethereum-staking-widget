import {
  borrowCapacity,
  collateralValueInLoan,
  collateralWithdrawLimit,
  healthFactorHundredths,
  ltvWad,
  remainingBorrow,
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
  banned: boolean | undefined;
};

/** what the position can borrow and withdraw, and how close it is to liquidation */
export const getPositionLimits = (
  {
    price,
    isPaused,
    isFrozen,
    market,
    maxLtv,
    activation,
    blockTimestamp,
    availableLiquidity,
  }: LendMarketSnapshot,
  { collateral, buckets, debt, banned }: GetPositionLimitsArgs,
) => {
  const { minActivationAmount, activatingLockDuration } = activation;
  const totalValue = price && collateralValueInLoan(collateral, price);
  const activeValue =
    price && buckets ? collateralValueInLoan(buckets.active, price) : undefined;

  const canBorrow = !isPaused && !isFrozen && banned === false;
  const borrowRoom =
    canBorrow && buckets && activeValue !== undefined && debt !== undefined
      ? remainingBorrow(
          borrowCapacity(buckets.active, activeValue, minActivationAmount),
          maxLtv,
          debt,
        )
      : undefined;

  // `unlockTime` is not earlier than the lock start, so this cannot end the lock early
  const isLockOver =
    activatingLockDuration === 0 ||
    (!!buckets &&
      blockTimestamp >= buckets.unlockTime + BigInt(activatingLockDuration));
  // without the oracle price only a position without debt has a known limit
  const isLimitKnown = debt === 0n || price !== undefined;
  const withdrawLimit = !isLimitKnown
    ? undefined
    : buckets && debt !== undefined
      ? collateralWithdrawLimit(
          { ...buckets, debt },
          market,
          price,
          minActivationAmount,
          isLockOver ? 'unlocked' : 'unknown',
        )
      : debt === 0n && isLockOver
        ? { min: collateral, max: collateral, clearsInactive: true }
        : undefined;
  // a freeze blocks a withdrawal only while there is debt
  const canWithdrawCollateral = !isPaused && (!isFrozen || debt === 0n);

  return {
    totalValue,
    activeValue,
    maxBorrowAssets:
      borrowRoom !== undefined && borrowRoom > availableLiquidity
        ? availableLiquidity
        : borrowRoom,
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
