import {
  collateralWithdrawLimit,
  minActivationBindsWithdrawal,
  type CollateralWithdrawLimit,
  type MarketLltv,
  type StEthRate,
} from 'modules/lend';

import { getFollowedMax } from '../../utils/followed-max';
import { STETH_DATA_UNAVAILABLE } from '../collateral-tokens';
import {
  getMinWithdrawnCollateral,
  getWithdrawTokenRange,
  getWithdrawnCollateral,
} from './withdraw-amounts';

import type { SupplyBuckets } from '../supply/supply-amounts';

export const EXCEEDS_AVAILABLE = 'Amount exceeds available to withdraw';
export const BELOW_MIN_WITHDRAWAL = 'Amount below minimum withdrawal';
export const LIMIT_CHANGED =
  'The amount you can withdraw changed. Check the amount and try again.';

type WithdrawRulesArgs = {
  /** in the form token */
  amount: bigint;
  isStEth: boolean;
  stEthRate: StEthRate | undefined;
  limit: CollateralWithdrawLimit;
};

/** the collateral a withdrawal takes, or why the market refuses it */
type CheckedWithdrawal =
  | { collateral: bigint; refusal?: undefined }
  | { collateral?: undefined; refusal: string };

/** checks an amount of the form against the limit of the position */
export const checkWithdrawal = ({
  amount,
  isStEth,
  stEthRate,
  limit,
}: WithdrawRulesArgs): CheckedWithdrawal => {
  const range = getWithdrawTokenRange({ isStEth, stEthRate, limit });
  const collateral = getWithdrawnCollateral({
    isStEth,
    stEthRate,
    limit,
    amount,
  });
  if (!range || collateral === undefined)
    return { refusal: STETH_DATA_UNAVAILABLE };
  if (amount > range.max) return { refusal: EXCEEDS_AVAILABLE };
  if (collateral < getMinWithdrawnCollateral(isStEth, limit))
    return { refusal: BELOW_MIN_WITHDRAWAL };
  return { collateral };
};

// The debt grows with every block, so the limit read at the send is a
// little under the one the form showed. This much is taken as the same.
const LIMIT_DRIFT_DIVISOR = 10_000n;

type CollateralToSendArgs = {
  /** the collateral the form showed for its amount */
  shownCollateral: bigint;
  isStEth: boolean;
  /** the limit of the position right before the send */
  limit: CollateralWithdrawLimit;
};

/**
 * The collateral the transaction takes: what the form showed, never more.
 * A limit that moved a little under it gives the whole limit; one that
 * moved further is refused.
 */
export const getCollateralToSend = ({
  shownCollateral,
  isStEth,
  limit,
}: CollateralToSendArgs): CheckedWithdrawal => {
  const drift = shownCollateral - limit.max;
  if (drift > shownCollateral / LIMIT_DRIFT_DIVISOR)
    return { refusal: LIMIT_CHANGED };
  const collateral = drift > 0n ? limit.max : shownCollateral;
  if (!collateral || collateral < getMinWithdrawnCollateral(isStEth, limit))
    return { refusal: LIMIT_CHANGED };
  return { collateral };
};

type FollowedLimitArgs = {
  amount: bigint | null;
  previousMax: bigint | undefined;
  nextMax: bigint | undefined;
};

/**
 * The amount of the form when its maximum moved. An amount that was the
 * whole maximum follows it down, as the debt grows. It does not follow it
 * up: a larger withdrawal is for the user to choose.
 */
export const getFollowedWithdrawMax = (args: FollowedLimitArgs) => {
  const { previousMax, nextMax } = args;
  return previousMax !== undefined &&
    nextMax !== undefined &&
    nextMax < previousMax
    ? getFollowedMax(args)
    : undefined;
};

/** why nothing can leave: the debt, the minimum for a loan, or a lot that still matures */
export type WithdrawLockReason = 'debt' | 'minimum' | 'maturing';

type LockReasonArgs = {
  /** undefined when the limit is not known: then nothing is said */
  limit: CollateralWithdrawLimit | undefined;
  buckets: SupplyBuckets | undefined;
  debt: bigint | undefined;
  price: bigint | undefined;
  market: MarketLltv;
  minActivation: bigint;
};

/** names what holds the whole collateral; none when some of it can leave */
export const getWithdrawLockReason = ({
  limit,
  buckets,
  debt,
  price,
  market,
  minActivation,
}: LockReasonArgs): WithdrawLockReason | undefined => {
  if (!limit || limit.max > 0n || !buckets || debt === undefined)
    return undefined;
  // the same position with its maturing lot free to leave
  const unlocked = collateralWithdrawLimit(
    { ...buckets, debt },
    market,
    price,
    minActivation,
    'unlocked',
  );
  if (buckets.activating + buckets.dust > 0n && unlocked.max > 0n)
    return 'maturing';
  if (!debt) return undefined;
  return minActivationBindsWithdrawal(debt, market, price, minActivation)
    ? 'minimum'
    : 'debt';
};
