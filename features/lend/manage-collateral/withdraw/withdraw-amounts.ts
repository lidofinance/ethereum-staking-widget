import {
  stEthForWstEth,
  stEthWithdrawInWstEth,
  stEthWithdrawnFrom,
  wstEthToStEth,
  type CollateralWithdrawLimit,
  type StEthRate,
} from 'modules/lend';

import type { SupplyBuckets } from '../supply/supply-amounts';

// "Collateral" is the token the core holds, wstETH on the stETH path.
// A "token" amount is in the token of the form: the same number for the
// collateral token, converted at the rate for stETH.

/** the amounts a withdrawal can be, in one token */
export type WithdrawRange = { min: bigint; max: bigint };

type RateArgs = {
  /** the form token is stETH, which the collateral is unwrapped to */
  isStEth: boolean;
  /** needed for stETH only; undefined when it is not read */
  stEthRate: StEthRate | undefined;
};

type TokenLimitArgs = RateArgs & { limit: CollateralWithdrawLimit };

/**
 * The limit in the form token. For stETH the maximum is what the collateral
 * maximum unwraps to, and the minimum is rounded up so that it clears the
 * collateral minimum. Undefined for stETH without its rate.
 */
export const getWithdrawTokenRange = ({
  isStEth,
  stEthRate,
  limit,
}: TokenLimitArgs): WithdrawRange | undefined => {
  if (!isStEth) return { min: limit.min, max: limit.max };
  if (!stEthRate) return undefined;
  const max = stEthWithdrawnFrom(limit.max, stEthRate);
  const min = limit.min > 0n ? stEthForWstEth(limit.min, stEthRate) : 0n;
  return { min: min > max ? max : min, max };
};

type CollateralInTokenArgs = RateArgs & { collateral: bigint };

/** a collateral amount as the form shows it; undefined for stETH without its rate */
export const getCollateralInToken = ({
  isStEth,
  stEthRate,
  collateral,
}: CollateralInTokenArgs) => {
  if (!isStEth) return collateral;
  return stEthRate ? wstEthToStEth(collateral, stEthRate) : undefined;
};

type WithdrawnCollateralArgs = TokenLimitArgs & { amount: bigint };

/**
 * The collateral to take out for an amount of the form. For stETH it is
 * rounded up with room for the loss of the unwrap, so the account gets no
 * less than the amount, and never more than the limit. The whole maximum
 * of the form takes the whole collateral maximum. Undefined for stETH
 * without its rate.
 */
export const getWithdrawnCollateral = ({
  isStEth,
  stEthRate,
  limit,
  amount,
}: WithdrawnCollateralArgs) => {
  if (!isStEth) return amount;
  if (!stEthRate) return undefined;
  if (amount === 0n) return 0n;
  // the maximum of the form is the whole collateral maximum
  if (amount >= stEthWithdrawnFrom(limit.max, stEthRate)) return limit.max;
  const collateral = stEthWithdrawInWstEth(amount, stEthRate);
  return collateral > limit.max ? limit.max : collateral;
};

/** the least collateral a withdrawal takes: the stETH path cannot take zero */
export const getMinWithdrawnCollateral = (
  isStEth: boolean,
  limit: CollateralWithdrawLimit,
) => (isStEth && limit.min === 0n ? 1n : limit.min);

/** true when the maturing and non-maturing parts cannot leave now */
export const isInactiveLocked = (
  { activating, dust }: SupplyBuckets,
  limit: CollateralWithdrawLimit,
) => !limit.clearsInactive && activating + dust > 0n;

export type BreakdownValue = { before: bigint; after?: bigint };

/** the parts of the collateral, with what the withdrawal leaves of each */
export type WithdrawBreakdown = {
  /** undefined for a part the position does not have */
  maturing?: BreakdownValue;
  nonMaturing?: BreakdownValue;
  active: BreakdownValue;
  /** the active collateral that has to stay */
  locked: BreakdownValue;
  /** the active collateral that can leave */
  withdrawable: BreakdownValue;
};

type WithdrawBreakdownArgs = {
  buckets: SupplyBuckets;
  limit: CollateralWithdrawLimit;
  /** a valid withdrawal, in collateral; undefined shows the position as it is */
  withdrawnCollateral: bigint | undefined;
};

const clamp = (value: bigint, low: bigint, high: bigint) =>
  value < low ? low : value > high ? high : value;

/**
 * The collateral by its parts, in collateral units. A withdrawal takes the
 * maturing and non-maturing parts whole and the rest from active.
 */
export const getWithdrawBreakdown = ({
  buckets,
  limit,
  withdrawnCollateral,
}: WithdrawBreakdownArgs): WithdrawBreakdown => {
  const { active, activating, dust } = buckets;
  const isLocked = isInactiveLocked(buckets, limit);
  // a locked inactive part stays: everything comes from active
  const inactiveTaken = isLocked ? 0n : limit.min;
  const withdrawable = clamp(limit.max - inactiveTaken, 0n, active);
  const takenFromActive =
    withdrawnCollateral === undefined
      ? undefined
      : clamp(withdrawnCollateral - inactiveTaken, 0n, withdrawable);

  const change = (before: bigint, after: bigint | undefined) =>
    after === undefined || after === before ? { before } : { before, after };
  const inactiveAfter =
    takenFromActive === undefined || isLocked ? undefined : 0n;

  return {
    maturing: activating > 0n ? change(activating, inactiveAfter) : undefined,
    nonMaturing: dust > 0n ? change(dust, inactiveAfter) : undefined,
    active: change(
      active,
      takenFromActive === undefined ? undefined : active - takenFromActive,
    ),
    locked: { before: active - withdrawable },
    withdrawable: change(
      withdrawable,
      takenFromActive === undefined
        ? undefined
        : withdrawable - takenFromActive,
    ),
  };
};
