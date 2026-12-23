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
