import {
  borrowCapacity,
  collateralValueInLoan,
  collateralWithdrawLimit,
  healthFactorHundredths,
  ltvWad,
  remainingBorrow,
} from '../math';
import type { MarketSnapshot } from './market';

type Buckets = {
  active: bigint;
  activating: bigint;
  dust: bigint;
  unlockTime: bigint;
};

export const positionLimits = (
  {
    price,
    isPaused,
    isFrozen,
    market,
    maxLtv,
    activation,
    blockTimestamp,
    availableLiquidity,
  }: MarketSnapshot,
  {
    collateral,
    buckets,
    debt,
    banned,
  }: {
    collateral: bigint;
    buckets: Buckets | undefined;
    debt: bigint | undefined;
    banned: boolean | undefined;
  },
) => {
  const { minActivationAmount, activatingLockDuration } = activation;
  const totalValue = price && collateralValueInLoan(collateral, price);
  const activeValue =
    price && buckets ? collateralValueInLoan(buckets.active, price) : undefined;
  const capacity =
    !isPaused &&
    !isFrozen &&
    banned === false &&
    buckets &&
    activeValue !== undefined &&
    debt !== undefined
      ? remainingBorrow(
          borrowCapacity(buckets.active, activeValue, minActivationAmount),
          maxLtv,
          debt,
        )
      : undefined;
  const lockEnded =
    activatingLockDuration === 0 ||
    (buckets &&
      blockTimestamp >= buckets.unlockTime + BigInt(activatingLockDuration));
  const withdraw =
    buckets && debt !== undefined
      ? collateralWithdrawLimit(
          { ...buckets, debt },
          market,
          price,
          minActivationAmount,
          lockEnded ? 'unlocked' : 'unknown',
        )
      : debt === 0n && lockEnded
        ? { min: collateral, max: collateral, clearsInactive: true }
        : undefined;
  return {
    totalValue,
    activeValue,
    maxBorrowAssets:
      capacity !== undefined && capacity > availableLiquidity
        ? availableLiquidity
        : capacity,
    withdraw: isPaused || (isFrozen && debt !== 0n) ? undefined : withdraw,
    currentLtv: ltvWad(debt, totalValue),
    activeLtv: ltvWad(debt, activeValue),
    healthFactorHundredths:
      totalValue !== undefined && debt !== undefined
        ? healthFactorHundredths(totalValue, market.lltv, debt)
        : undefined,
  };
};
