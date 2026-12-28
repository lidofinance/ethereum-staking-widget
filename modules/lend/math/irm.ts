import { ratePerSecondToApy, supplyRatePerSecond } from './rates';
import { WAD } from './units';

// Port of the lido-lend-irm contracts; rates are WAD per second. Signed
// bigint division truncates toward zero like Solidity's.

export type AdaptiveCurveParams = {
  curveSteepness: bigint;
  adjustmentSpeed: bigint;
  targetUtilization: bigint;
  initialRateAtTarget: bigint;
  minRateAtTarget: bigint;
  maxRateAtTarget: bigint;
  // 0 means no cap
  maxBorrowRate: bigint;
};

export type LinearKinkParams = {
  optimalUtilization: bigint;
  baseRate: bigint;
  slope1: bigint;
  slope2: bigint;
};

/** the borrow rate of a rate model at any utilization */
export type RateCurve = {
  targetUtilization: bigint;
  // 0 means no cap
  maxBorrowRate: bigint;
  getBorrowRate: (utilization: bigint) => bigint;
};

const wMul = (x: bigint, y: bigint) => (x * y) / WAD;
const wDiv = (x: bigint, y: bigint) => (x * WAD) / y;

const LN_2 = 693_147_180_559_945_309n;
const LN_WEI = -41_446_531_673_892_822_312n;
const WEXP_UPPER_BOUND = 93_859_467_695_000_404_319n;
const WEXP_UPPER_VALUE =
  57_716_089_161_558_943_949_701_069_502_944_508_345_128_422_502_756_744_429_568n;

// ExpLib.wExp, with its saturation and signed rounding
const wExp = (x: bigint) => {
  if (x < LN_WEI) return 0n;
  if (x >= WEXP_UPPER_BOUND) return WEXP_UPPER_VALUE;
  const q = (x + (x < 0n ? -LN_2 : LN_2) / 2n) / LN_2;
  const r = x - q * LN_2;
  const expR = WAD + r + wMul(r, r) / 2n;
  return q >= 0n ? expR << q : expR >> -q;
};

/**
 * The curve of AdaptiveCurveIrm. It is drawn from the rate at target that
 * `borrowRateView` averages over `elapsedSeconds`, so its point at the
 * current utilization equals the rate the market reports.
 */
export const getAdaptiveCurve = (
  params: AdaptiveCurveParams,
  storedRateAtTarget: bigint,
  currentUtilization: bigint,
  elapsedSeconds: bigint,
): RateCurve => {
  const {
    targetUtilization,
    curveSteepness,
    adjustmentSpeed,
    initialRateAtTarget,
    minRateAtTarget,
    maxRateAtTarget,
    maxBorrowRate,
  } = params;
  if (
    targetUtilization <= 0n ||
    targetUtilization >= WAD ||
    curveSteepness < WAD ||
    minRateAtTarget < 0n ||
    initialRateAtTarget < minRateAtTarget ||
    initialRateAtTarget > maxRateAtTarget ||
    storedRateAtTarget < 0n ||
    adjustmentSpeed < 0n
  )
    throw new Error('Invalid adaptive rate model');

  const getError = (utilization: bigint) =>
    wDiv(
      utilization - targetUtilization,
      utilization > targetUtilization
        ? WAD - targetUtilization
        : targetUtilization,
    );
  const getRateAtTarget = (linearAdaptation: bigint) => {
    const rate = wMul(storedRateAtTarget, wExp(linearAdaptation));
    if (rate < minRateAtTarget) return minRateAtTarget;
    return rate > maxRateAtTarget ? maxRateAtTarget : rate;
  };

  const linearAdaptation =
    wMul(adjustmentSpeed, getError(currentUtilization)) * elapsedSeconds;
  const averageRateAtTarget =
    storedRateAtTarget === 0n
      ? initialRateAtTarget
      : linearAdaptation === 0n
        ? storedRateAtTarget
        : (storedRateAtTarget +
            getRateAtTarget(linearAdaptation) +
            2n * getRateAtTarget(linearAdaptation / 2n)) /
          4n;

  const getBorrowRate = (utilization: bigint) => {
    const slope =
      utilization < targetUtilization
        ? WAD - wDiv(WAD, curveSteepness)
        : curveSteepness - WAD;
    const rate = wMul(
      WAD + wMul(slope, getError(utilization)),
      averageRateAtTarget,
    );
    return maxBorrowRate && rate > maxBorrowRate ? maxBorrowRate : rate;
  };

  return { targetUtilization, maxBorrowRate, getBorrowRate };
};

/** the curve of LinearKinkIrm */
export const getLinearKinkCurve = ({
  optimalUtilization,
  baseRate,
  slope1,
  slope2,
}: LinearKinkParams): RateCurve => {
  if (optimalUtilization <= 0n || optimalUtilization >= WAD)
    throw new Error('Invalid linear rate model');

  const getBorrowRate = (utilization: bigint) =>
    utilization <= optimalUtilization
      ? baseRate + wMul(slope1, wDiv(utilization, optimalUtilization))
      : baseRate +
        slope1 +
        wMul(
          slope2,
          wDiv(utilization - optimalUtilization, WAD - optimalUtilization),
        );

  return {
    targetUtilization: optimalUtilization,
    maxBorrowRate: 0n,
    getBorrowRate,
  };
};

// the lowest utilization at which the cap binds; none when it never does
const getCapUtilization = ({ maxBorrowRate, getBorrowRate }: RateCurve) => {
  if (!maxBorrowRate || getBorrowRate(WAD) < maxBorrowRate) return undefined;
  let low = 0n;
  let high = WAD;
  while (low < high) {
    const middle = (low + high) / 2n;
    if (getBorrowRate(middle) < maxBorrowRate) low = middle + 1n;
    else high = middle;
  }
  return low;
};

const toApy = (ratePerSecond: bigint) => {
  const apy = ratePerSecondToApy(ratePerSecond);
  if (apy === undefined) throw new Error('Invalid rate model rate');
  return apy;
};

type MarketRates = {
  borrowRatePerSecond: bigint;
  supplyApy: number | undefined;
};

const UTILIZATION_STEP = WAD / 100n;

/**
 * The curve as chart points: one per percent of utilization, plus the
 * current point, the target and the point where the cap starts to bind.
 */
export const sampleRateCurve = (
  curve: RateCurve,
  currentUtilization: bigint,
  feeWad: bigint,
  marketRates: MarketRates,
) => {
  const { targetUtilization, maxBorrowRate, getBorrowRate } = curve;
  // a curve that disagrees with the market's own rate must not be drawn
  if (
    getBorrowRate(currentUtilization) !== marketRates.borrowRatePerSecond ||
    marketRates.supplyApy === undefined
  )
    throw new Error('Rate model does not match the market rate');
  const currentSupplyApy = marketRates.supplyApy;

  const toPoint = (utilization: bigint) => {
    const borrowRate = getBorrowRate(utilization);
    return {
      utilizationPercent: Number(utilization) / 1e16,
      borrowApy: toApy(borrowRate),
      supplyApy:
        utilization === currentUtilization
          ? currentSupplyApy
          : toApy(supplyRatePerSecond(borrowRate, WAD, utilization, feeWad)),
    };
  };

  const capUtilization = getCapUtilization(curve);
  const utilizations = new Set([currentUtilization, targetUtilization]);
  if (capUtilization !== undefined) utilizations.add(capUtilization);
  for (
    let utilization = 0n;
    utilization <= WAD;
    utilization += UTILIZATION_STEP
  )
    utilizations.add(utilization);

  return {
    points: [...utilizations].sort((a, b) => Number(a - b)).map(toPoint),
    target: toPoint(targetUtilization),
    current: toPoint(currentUtilization),
    capApy: maxBorrowRate ? toApy(maxBorrowRate) : undefined,
  };
};
