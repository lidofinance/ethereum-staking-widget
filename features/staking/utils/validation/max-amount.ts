import { maxBN, minBN } from 'utils/bn';

type GetMaxAmountArgs = {
  balance: bigint;
  limit?: bigint;
  /** keeps `gasCost` and `padding` */
  isPadded?: boolean;
  gasCost?: bigint;
  padding?: bigint;
};

/** never below 0 */
export const getMaxAmount = ({
  balance,
  limit,
  isPadded = false,
  gasCost = 0n,
  padding = 0n,
}: GetMaxAmountArgs): bigint => {
  const max = isPadded ? balance - padding - gasCost : balance;
  return minBN(maxBN(max, 0n), limit);
};
