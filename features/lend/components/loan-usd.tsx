import { Skeleton } from '@lidofinance/lido-app-ui';

import { FormatPrice } from 'shared/formatters';
import { FormatLargeAmount } from 'shared/formatters/format-large-amount';

import { useLoanUsdAmount } from '../hooks/use-loan-usd-amount';

import { LEND_DATA_UNAVAILABLE } from '../utils/format';

import type { LendMarketId } from '../routing/pages';

type LoanUsdProps = {
  marketId: LendMarketId;
  // in loan token units
  amount: bigint | undefined;
  // "$1.2M" instead of the full price
  isShortened?: boolean;
};

/** a loan token amount as its USD value */
export const LoanUsd = ({ marketId, amount, isShortened }: LoanUsdProps) => {
  const { usdAmount, isLoading } = useLoanUsdAmount(marketId, amount);

  if (isLoading && amount !== undefined) return <Skeleton width={56} />;
  return isShortened ? (
    <FormatLargeAmount fallback={LEND_DATA_UNAVAILABLE} amount={usdAmount} />
  ) : (
    <FormatPrice fallback={LEND_DATA_UNAVAILABLE} amount={usdAmount} />
  );
};
