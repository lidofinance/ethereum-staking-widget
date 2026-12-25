type FollowedMaxArgs = {
  amount: bigint | null;
  /** the maximum the amount was typed against; undefined when not read */
  previousMax: bigint | undefined;
  nextMax: bigint | undefined;
};

/**
 * The amount of a form whose maximum moved. An amount that was the whole
 * maximum follows it, so it stays the whole maximum. Undefined when the
 * amount stays as it is.
 */
export const getFollowedMax = ({
  amount,
  previousMax,
  nextMax,
}: FollowedMaxArgs) =>
  // zero is a field being typed in, not a chosen maximum
  !!amount &&
  !!previousMax &&
  nextMax !== undefined &&
  previousMax !== nextMax &&
  amount === previousMax
    ? nextMax
    : undefined;

/**
 * The same for a maximum that the debt lowers with every block. The amount
 * follows it down only: a larger amount is for the user to choose.
 */
export const getFollowedMaxDown = (args: FollowedMaxArgs) => {
  const { previousMax, nextMax } = args;
  return previousMax !== undefined &&
    nextMax !== undefined &&
    nextMax < previousMax
    ? getFollowedMax(args)
    : undefined;
};

/**
 * The maximum to compare the next one with. A maximum that is not read for
 * a moment is not a new one. One that rose over an amount that was the
 * whole maximum is not taken either: the amount still stands at the old
 * maximum, and follows when the next one falls under it.
 */
export const getComparedMax = ({
  amount,
  previousMax,
  nextMax,
}: FollowedMaxArgs) => {
  if (nextMax === undefined) return previousMax;
  const isAtPreviousMax = !!amount && amount === previousMax;
  return isAtPreviousMax && nextMax > amount ? previousMax : nextMax;
};
