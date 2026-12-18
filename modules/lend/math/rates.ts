import { maxUint256 } from 'viem';

import { ceilDiv, positiveDifference, WAD } from './units';

const SECONDS_PER_YEAR = 31_536_000;
const VIRTUAL_SHARES = 1_000_000n;

export const debtAssetsUp = (
  borrowShares: bigint,
  totalBorrowAssets: bigint,
  totalBorrowShares: bigint,
) =>
  ceilDiv(
    borrowShares * (totalBorrowAssets + 1n),
    totalBorrowShares + VIRTUAL_SHARES,
  );

// The core floors each term of MathLib.wTaylorCompounded separately.
const compoundedRate = (ratePerSecond: bigint, elapsed: bigint) => {
  const first = ratePerSecond * elapsed;
  const second = (first * first) / (2n * WAD);
  return first + second + (second * first) / (3n * WAD);
};

export const accruedInterest = (
  totalBorrowAssets: bigint,
  ratePerSecond: bigint,
  elapsed: bigint,
) => (totalBorrowAssets * compoundedRate(ratePerSecond, elapsed)) / WAD;

export const supplyRatePerSecond = (
  borrowRatePerSecond: bigint,
  totalSupplyAssets: bigint,
  totalBorrowAssets: bigint,
  feeWad: bigint,
) =>
  totalSupplyAssets === 0n
    ? 0n
    : (((borrowRatePerSecond * totalBorrowAssets) / totalSupplyAssets) *
        (WAD - feeWad)) /
      WAD;

export const ratePerSecondToApy = (ratePerSecond: bigint) => {
  const apy =
    Math.expm1(
      SECONDS_PER_YEAR * Math.log1p(Number(ratePerSecond) / Number(WAD)),
    ) * 100;
  return Number.isFinite(apy) ? apy : undefined;
};

// Allow for 15 minutes of accrual during approval and signing, plus a unit for rounding.
export const supplyCapHeadroom = (
  totalBorrowAssets: bigint,
  borrowRatePerSecond: bigint,
) =>
  totalBorrowAssets === 0n || borrowRatePerSecond === 0n
    ? 0n
    : ceilDiv(
        totalBorrowAssets * compoundedRate(borrowRatePerSecond, 900n),
        WAD,
      ) + 1n;

export const lendableRoom = (maxDeposit: bigint, headroom: bigint) =>
  maxDeposit === maxUint256
    ? maxDeposit
    : positiveDifference(maxDeposit, headroom);

export const intrinsicApy = (smaApr?: number) => {
  if (smaApr === undefined || !Number.isFinite(smaApr)) return;
  const apy = ((1 + smaApr / 100 / 365) ** 365 - 1) * 100;
  return Number.isFinite(apy) ? apy : undefined;
};

export const apySpread = (
  intrinsic: number | undefined,
  borrow: number | undefined,
  weight: bigint | undefined,
) => {
  if (intrinsic === undefined || weight === undefined) return;
  if (weight === 0n) return intrinsic;
  if (borrow === undefined) return;
  return intrinsic - (Number(weight) / Number(WAD)) * borrow;
};
