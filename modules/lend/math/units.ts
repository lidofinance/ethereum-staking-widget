// Protocol scales of the Lend core. The contracts compare with these exact values.
export const WAD = 10n ** 18n;
export const ORACLE_PRICE_SCALE = 10n ** 36n;

export const ceilDiv = (a: bigint, b: bigint) => (a + b - 1n) / b;

export const positiveDifference = (a: bigint, b: bigint) =>
  a > b ? a - b : 0n;
