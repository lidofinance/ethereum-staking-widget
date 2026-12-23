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
