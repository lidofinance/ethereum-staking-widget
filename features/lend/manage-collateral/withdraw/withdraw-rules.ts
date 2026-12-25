import {
  collateralWithdrawLimit,
  minActivationBindsWithdrawal,
  type CollateralWithdrawLimit,
  type MarketLltv,
  type StEthRate,
} from 'modules/lend';

import { fitToMovedLimit } from '../../utils/moved-limit';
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
export type CheckedWithdrawal =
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
  const collateral = fitToMovedLimit(shownCollateral, limit.max);
  if (!collateral || collateral < getMinWithdrawnCollateral(isStEth, limit))
    return { refusal: LIMIT_CHANGED };
  return { collateral };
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
