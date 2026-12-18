import { maxUint256 } from 'viem';

export const WAD = 10n ** 18n;
export const ORACLE_PRICE_SCALE = 10n ** 36n;
const BPS = 10_000n;
const MAX_INPUT_LENGTH = maxUint256.toString().length + 1;

export const ceilDiv = (a: bigint, b: bigint) => (a + b - 1n) / b;
export const positiveDifference = (a: bigint, b: bigint) =>
  a > b ? a - b : 0n;

export const parseLendAmount = (input: string, decimals: number) => {
  if (
    !Number.isInteger(decimals) ||
    decimals < 0 ||
    decimals > 18 ||
    input.length > MAX_INPUT_LENGTH ||
    !/^\d+([.,]\d+)?$/.test(input)
  )
    return undefined;
  const [whole, fraction = ''] = input.split(/[.,]/);
  if (fraction.length > decimals) return undefined;
  const amount = BigInt(whole + fraction.padEnd(decimals, '0'));
  return amount <= maxUint256 ? amount : undefined;
};

type AmountRange = { min: bigint; max: bigint };

export const sliderAmount = ({ min, max }: AmountRange, bps: bigint) => {
  if (bps < 0n || bps > BPS || min < 0n || max < min) return undefined;
  return min + ((max - min) * bps) / BPS;
};

export const sliderBps = ({ min, max }: AmountRange, amount: bigint) => {
  if (min < 0n || amount < min || amount > max) return undefined;
  return max === min ? BPS : ((amount - min) * BPS) / (max - min);
};
