import type { ContractFunctionReturnType } from 'viem';

import type { LEND_ABIS } from '../abi';
import { WAD } from './units';
import { ratePerSecondToApy, supplyRatePerSecond } from './rates';

type AdaptiveParams = ContractFunctionReturnType<
  typeof LEND_ABIS.lendCurveConfig,
  'view',
  'getCurveParams'
>;

const mul = (x: bigint, y: bigint) => (x * y) / WAD;
const div = (x: bigint, y: bigint) => (x * WAD) / y;

const LN_2 = 693_147_180_559_945_309n;

// Match ExpLib.wExp's saturation and signed rounding before averaging the three samples.
const exp = (x: bigint) => {
  if (x < -41_446_531_673_892_822_312n) return 0n;
  if (x >= 93_859_467_695_000_404_319n)
    return 57_716_089_161_558_943_949_701_069_502_944_508_345_128_422_502_756_744_429_568n;
  const q = (x + (x < 0n ? -LN_2 : LN_2) / 2n) / LN_2;
  const r = x - q * LN_2;
  const remainder = WAD + r + mul(r, r) / 2n;
  return q >= 0n ? remainder << q : remainder >> -q;
};

export const adaptiveCurve = (
  params: AdaptiveParams,
  stored: bigint,
  current: bigint,
  elapsed: bigint,
) => {
  const {
    targetUtilization: target,
    curveSteepness,
    adjustmentSpeed,
    initialRateAtTarget: initial,
    minRateAtTarget: min,
    maxRateAtTarget: max,
    maxBorrowRate: cap,
  } = params;
  if (
    target <= 0n ||
    target >= WAD ||
    curveSteepness < WAD ||
    min < 0n ||
    initial < min ||
    initial > max ||
    stored < 0n ||
    adjustmentSpeed < 0n
  )
    throw new Error('Invalid adaptive IRM');
  const error = (u: bigint) =>
    div(u - target, u > target ? WAD - target : target);
  const change = mul(adjustmentSpeed, error(current)) * elapsed;
  const adjusted = (delta: bigint) => {
    const rate = mul(stored, exp(delta));
    return rate < min ? min : rate > max ? max : rate;
  };
  const average =
    stored === 0n
      ? initial
      : change === 0n
        ? stored
        : (stored + adjusted(change) + 2n * adjusted(change / 2n)) / 4n;
  const borrow = (u: bigint) => {
    const slope =
      u < target ? WAD - div(WAD, curveSteepness) : curveSteepness - WAD;
    const rate = mul(WAD + mul(slope, error(u)), average);
    return cap && rate > cap ? cap : rate;
  };
  return { target, cap, borrow };
};

export const linearKinkCurve = ([
  target,
  base,
  slope1,
  slope2,
]: ContractFunctionReturnType<
  typeof LEND_ABIS.lendLinearKink,
  'view',
  'marketKinkParams'
>) => {
  if (target <= 0n || target >= WAD) throw new Error('Invalid linear IRM');
  const borrow = (u: bigint) =>
    u <= target
      ? base + mul(slope1, div(u, target))
      : base + slope1 + mul(slope2, div(u - target, WAD - target));
  return { target, cap: 0n, borrow };
};

type Curve = ReturnType<typeof adaptiveCurve>;

// Include the knee even when the cap starts between two percentage grid lines.
const firstCapped = ({ cap, borrow }: Curve) => {
  if (!cap || borrow(WAD) < cap) return undefined;
  let low = 0n;
  let high = WAD;
  while (low < high) {
    const mid = (low + high) / 2n;
    if (borrow(mid) < cap) low = mid + 1n;
    else high = mid;
  }
  return low;
};

const apy = (rate: bigint) => {
  const value = ratePerSecondToApy(rate);
  if (value === undefined) throw new Error('Invalid IRM rate');
  return value;
};

export const sampleCurve = (
  curve: Curve,
  current: bigint,
  fee: bigint,
  rates: { borrowRatePerSecond: bigint; supplyApy: number | undefined },
) => {
  const { target, borrow, cap } = curve;
  if (
    borrow(current) !== rates.borrowRatePerSecond ||
    rates.supplyApy === undefined
  )
    throw new Error('Inconsistent IRM rate');
  const currentSupplyApy = rates.supplyApy;
  const point = (u: bigint) => {
    const rate = borrow(u);
    return {
      utilization: Number(u) / 1e16,
      borrowApy: apy(rate),
      supplyApy:
        u === current
          ? currentSupplyApy
          : apy(supplyRatePerSecond(rate, WAD, u, fee)),
    };
  };
  const knee = firstCapped(curve);
  const grid = new Set([current, target]);
  if (knee !== undefined) grid.add(knee);
  for (let u = 0n; u <= WAD; u += WAD / 100n) grid.add(u);
  return {
    points: [...grid].sort((a, b) => Number(a - b)).map(point),
    target: point(target),
    current: point(current),
    cap: knee === undefined ? undefined : point(knee),
    capApy: cap ? apy(cap) : undefined,
  };
};
