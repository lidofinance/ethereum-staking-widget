import { getFollowedMax } from '../../utils/followed-max';

import type { LendWithdrawLimit } from './withdraw-limit';

/** the maximum a form shows and whether the vault, not the deposit, sets it */
export type ShownMax = Pick<LendWithdrawLimit, 'maxAssets' | 'isCapped'>;

type FollowedAmountArgs = {
  amount: bigint | null;
  previous: ShownMax;
  next: ShownMax;
};

/**
 * The amount of a form whose maximum moved. An amount that was the whole
 * deposit follows it while interest accrues, so it stays the whole deposit.
 * A maximum the vault caps is not followed: it can move by much more than
 * interest. Undefined when the amount stays as it is.
 */
export const getFollowedAmount = ({
  amount,
  previous,
  next,
}: FollowedAmountArgs) =>
  previous.isCapped || next.isCapped
    ? undefined
    : getFollowedMax({
        amount,
        previousMax: previous.maxAssets,
        nextMax: next.maxAssets,
      });
