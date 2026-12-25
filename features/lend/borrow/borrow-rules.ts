import { LEND_MARKET_FROZEN, LEND_MARKET_PAUSED } from '../consts';
import { fitToMovedLimit } from '../utils/moved-limit';

export const INSUFFICIENT_CAPACITY = 'Insufficient borrow capacity';
export const INSUFFICIENT_LIQUIDITY = 'Insufficient available liquidity';
export const ACCOUNT_RESTRICTED = 'Account restricted';
export const POSITION_UNAVAILABLE =
  'Could not read your position. Try again in a moment.';
export const LIMIT_CHANGED =
  'The amount you can borrow changed. Check the amount and try again.';

type BorrowLimitArgs = {
  /** what the active collateral backs on top of the debt */
  room: bigint;
  /** what the market has to lend now */
  liquidity: bigint;
};

export type BorrowLimit = {
  max: bigint;
  /** the market, not the collateral, sets the maximum */
  isLiquidityLimited: boolean;
};

/** the most the account can borrow now: by its collateral and by the market */
export const getBorrowLimit = ({
  room,
  liquidity,
}: BorrowLimitArgs): BorrowLimit =>
  liquidity < room
    ? { max: liquidity, isLiquidityLimited: true }
    : { max: room, isLiquidityLimited: false };

/** what an amount over the limit is told */
export const getOverLimitText = ({ isLiquidityLimited }: BorrowLimit) =>
  isLiquidityLimited ? INSUFFICIENT_LIQUIDITY : INSUFFICIENT_CAPACITY;

type BorrowBlockArgs = {
  isBanned: boolean;
  isPaused: boolean;
  isFrozen: boolean;
};

/** why no loan is given at all, whatever the amount; none when loans are given */
export const getBorrowBlockReason = ({
  isBanned,
  isPaused,
  isFrozen,
}: BorrowBlockArgs) => {
  if (isBanned) return ACCOUNT_RESTRICTED;
  if (isPaused) return LEND_MARKET_PAUSED;
  return isFrozen ? LEND_MARKET_FROZEN : undefined;
};

type BorrowAtSendArgs = BorrowBlockArgs & {
  /** the amount the form showed */
  amount: bigint;
  /** undefined when the position gives no limit */
  room: bigint | undefined;
  liquidity: bigint;
};

/** the amount to borrow, or why it is refused */
type CheckedBorrow =
  | { assets: bigint; refusal?: undefined }
  | { assets?: undefined; refusal: string };

/**
 * The loan the transaction takes, by the state right before it: what the
 * form showed, never more. A limit that moved a little under it gives the
 * whole limit; one that moved further is refused.
 */
export const checkBorrowAtSend = ({
  amount,
  room,
  liquidity,
  ...block
}: BorrowAtSendArgs): CheckedBorrow => {
  const blockReason = getBorrowBlockReason(block);
  if (blockReason) return { refusal: blockReason };
  if (room === undefined) return { refusal: POSITION_UNAVAILABLE };
  const assets = fitToMovedLimit(
    amount,
    getBorrowLimit({ room, liquidity }).max,
  );
  return assets ? { assets } : { refusal: LIMIT_CHANGED };
};
