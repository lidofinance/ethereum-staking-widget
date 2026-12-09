import { formatBalance } from 'utils';

/** the symbol alone while the amount is unknown */
export const formatTokenAmount = (symbol: string, amount?: bigint) =>
  amount === undefined ? symbol : `${formatBalance(amount).trimmed} ${symbol}`;
