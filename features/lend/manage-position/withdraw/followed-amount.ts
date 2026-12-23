import type { LendWithdrawLimit } from './withdraw-limit';

/** the maximum a form shows and whether the vault, not the deposit, sets it */
export type ShownMax = LendWithdrawLimit;

type FollowedAmountArgs = {
  amount: bigint | null;
  previous: ShownMax;
  next: ShownMax;
};

/**
 * The amount of a form whose maximum moved. An amount that was the whole
 * deposit follows it while interest accrues, so it stays the whole deposit.
 * A maximum set by the vault is not followed: it can move by much more than
 * interest. Undefined when the amount stays as it is.
 */
export const getFollowedAmount = ({
  amount,
  previous,
  next,
}: FollowedAmountArgs) =>
  amount !== null &&
  !previous.isLimited &&
  !next.isLimited &&
  previous.maxAssets !== undefined &&
  next.maxAssets !== undefined &&
  previous.maxAssets !== next.maxAssets &&
  amount === previous.maxAssets
    ? next.maxAssets
    : undefined;
