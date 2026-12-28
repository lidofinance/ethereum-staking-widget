/** the digits after the point a token amount is shown with */
export const SHOWN_AMOUNT_DIGITS = 4;

/** the amount cut to `digits` after the point, as the pages write it */
export const cutAmount = (amount: bigint, decimals: number, digits: number) => {
  if (digits >= decimals) return amount;
  return amount - (amount % 10n ** BigInt(decimals - digits));
};

/**
 * The amount rounded up to `digits` after the point. A limit shown shorter
 * than it is must not read as less: an amount typed from it has to pass.
 */
export const roundAmountUp = (
  amount: bigint,
  decimals: number,
  digits: number,
) => {
  if (digits >= decimals) return amount;
  const step = 10n ** BigInt(decimals - digits);
  const remainder = amount % step;
  return remainder ? amount - remainder + step : amount;
};
