import { Tooltip, Skeleton } from '@lidofinance/lido-app-ui';
import { formatUnits } from 'viem';

import { useEthUsd } from 'modules/web3';
import { compact, formatTokenAmount } from './format';
import type { LendMarketId } from './routing/pages';

export { percent, ratePercent, shortPercent, wadPercent } from './format';

const tokens = {
  eth: { loan: 'ETH', wrappedLoan: 'wETH', collateral: 'wstETH' },
  'usdc-dejaaa': { loan: 'USDC', wrappedLoan: 'USDC', collateral: 'deJAAA' },
  'usdc-dejtrsy': { loan: 'USDC', wrappedLoan: 'USDC', collateral: 'deJTRSY' },
} as const;

export const marketTokens = (id: LendMarketId) => tokens[id];

export const useLoanPrice = (id: LendMarketId) => {
  const { price, error, isLoading } = useEthUsd();
  if (marketTokens(id).loan === 'USDC') return 1;
  if (isLoading) return null;
  if (!price || error || price.latestAnswer <= 0n) return;
  return Number(formatUnits(price.latestAnswer, Number(price.decimals)));
};

const withUsdPrice =
  (format: (amount: number) => string) =>
  (
    value: bigint | undefined,
    decimals: number,
    price: number | null | undefined,
  ) => {
    if (price === null && value !== undefined) return <Skeleton width={56} />;
    if (value === undefined || !price) return '—';
    return format(Number(formatUnits(value, decimals)) * price);
  };

export const usd = withUsdPrice(
  (amount) =>
    `$${amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`,
);

export const usdCompact = withUsdPrice((amount) => `$${compact(amount)}`);

type AmountProps = {
  value: bigint | undefined;
  decimals: number;
  symbol: string;
};

export const Amount = ({ value, decimals, symbol }: AmountProps) => {
  if (value === undefined) return <span>—</span>;
  const amount = formatTokenAmount(value, decimals);
  const body = <span>{amount.value}</span>;
  if (!amount.full) return body;
  return (
    <Tooltip tabIndex={0} content={`${amount.full}\u00A0${symbol}`}>
      {body}
    </Tooltip>
  );
};
