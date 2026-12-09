import { TokenAmount, isTokenIcon } from '@lidofinance/lido-app-ui';

import { formatTokenAmount } from 'shared/formatters';

type TxAmountProps = {
  /** a display symbol, e.g. stETH */
  symbol: string;
  amount: bigint;
};

/** a stage's amount line: the token's glyph, when it has one, and the amount */
export const TxAmount = ({ symbol, amount }: TxAmountProps) => {
  const text = formatTokenAmount(symbol, amount);
  return isTokenIcon(symbol) ? (
    <TokenAmount symbol={symbol} amount={text} />
  ) : (
    <>{text}</>
  );
};
