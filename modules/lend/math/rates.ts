import { maxUint256 } from 'viem';

import { ceilDiv, positiveDifference, WAD } from './units';

// a 365-day year, the basis of the IRM configs
const SECONDS_PER_YEAR = 31_536_000;
// SharesMathLib adds these to the totals: 1 asset and 1e6 shares
const VIRTUAL_SHARES = 1_000_000n;
// the poll age, the approval block and the wait in the wallet
const SUPPLY_CAP_ACCRUAL_WINDOW_SECONDS = 15n * 60n;

/** borrow shares as assets, rounded up like the core's `toAssetsUp` */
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
const compoundedRate = (ratePerSecond: bigint, elapsedSeconds: bigint) => {
  const first = ratePerSecond * elapsedSeconds;
  const second = (first * first) / (2n * WAD);
  return first + second + (second * first) / (3n * WAD);
};

/** the interest the core adds to both totals after `elapsedSeconds` */
export const accruedInterest = (
  totalBorrowAssets: bigint,
  ratePerSecond: bigint,
  elapsedSeconds: bigint,
) => (totalBorrowAssets * compoundedRate(ratePerSecond, elapsedSeconds)) / WAD;

/** borrow rate x utilization x (1 - fee), at the rate level before compounding */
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

/** a WAD per-second rate as an annual percentage; display only, so a float */
export const ratePerSecondToApy = (ratePerSecond: bigint) => {
  const apy =
    Math.expm1(
      SECONDS_PER_YEAR * Math.log1p(Number(ratePerSecond) / Number(WAD)),
    ) * 100;
  return Number.isFinite(apy) ? apy : undefined;
};

/**
 * Interest lands in the total supply, so the room under the cap shrinks every
 * block. This is the interest of the accrual window, plus a unit for rounding.
 */
export const supplyCapHeadroom = (
  totalBorrowAssets: bigint,
  borrowRatePerSecond: bigint,
) =>
  totalBorrowAssets === 0n || borrowRatePerSecond === 0n
    ? 0n
    : ceilDiv(
        totalBorrowAssets *
          compoundedRate(
            borrowRatePerSecond,
            SUPPLY_CAP_ACCRUAL_WINDOW_SECONDS,
          ),
        WAD,
      ) + 1n;

/** `maxDeposit` less the headroom; uint256 max means no cap */
export const lendableRoom = (maxDeposit: bigint, headroom: bigint) =>
  maxDeposit === maxUint256
    ? maxDeposit
    : positiveDifference(maxDeposit, headroom);
