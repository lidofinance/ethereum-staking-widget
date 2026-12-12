import { formatBalance } from 'utils';

/** the symbol alone while the amount is unknown */
export const formatTokenAmount = (
  symbol: string,
  amount?: bigint,
  decimals = 18,
) =>
  amount === undefined
    ? symbol
    : `${formatBalance(amount, { decimals }).trimmed} ${symbol}`;
