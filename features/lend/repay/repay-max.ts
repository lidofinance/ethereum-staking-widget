import { getFollowedMax } from '../utils/followed-max';

/**
 * The maximum an amount follows: the whole debt. A maximum set by the
 * wallet is not followed: it moves with the gas price, not with the debt.
 */
export const getFollowedRepayMax = (
  maxAmount: bigint | undefined,
  debt: bigint | undefined,
) =>
  maxAmount !== undefined && !!debt && maxAmount === debt ? debt : undefined;

/** the maximum an amount was last compared with, in the token it was in */
export type FollowedRepayMax = { token: string; max: bigint | undefined };

type FollowRepayMaxArgs = {
  previous: FollowedRepayMax;
  token: string;
  amount: bigint | null;
  followedMax: bigint | undefined;
};

type FollowRepayMaxStep = {
  /** what the next step compares with */
  next: FollowedRepayMax;
  /** the amount to set; undefined when it stays */
  amount: bigint | undefined;
};

/**
 * One step of an amount that follows the whole debt as interest accrues.
 * The next step compares with the new maximum, so the amount keeps
 * following it. A maximum that is not read for a moment keeps the last one.
 */
export const followRepayMax = ({
  previous,
  token,
  amount,
  followedMax,
}: FollowRepayMaxArgs): FollowRepayMaxStep => {
  // a maximum of another token is not comparable
  if (previous.token !== token)
    return { next: { token, max: followedMax }, amount: undefined };
  return {
    next: { token, max: followedMax ?? previous.max },
    amount: getFollowedMax({
      amount,
      previousMax: previous.max,
      nextMax: followedMax,
    }),
  };
};
