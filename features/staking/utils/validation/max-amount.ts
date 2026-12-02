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
  let max = isPadded ? balance - padding - gasCost : balance;
  if (max < 0n) max = 0n;
  if (limit !== undefined && max > limit) max = limit;
  return max;
};
