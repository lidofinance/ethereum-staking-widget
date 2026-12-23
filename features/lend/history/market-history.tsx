import { H2, Stack } from '@lidofinance/lido-app-ui';

import { LoanUsd } from '../components/loan-usd';
import { HistoryCard, type HistoryKindOption } from './history-card';
import { getMarketAmount } from './utils/format';

import lendStyles from '../lend.module.css';

import type { LendHistoryRange, LendMarketSnapshot } from 'modules/lend';
import type { LendMarketId } from '../routing/pages';

const AMOUNT_KIND_OPTIONS: HistoryKindOption[] = [
  { kind: 'total-supply', tab: 'Supply', title: 'Total supply (USD)' },
  { kind: 'total-borrow', tab: 'Borrow', title: 'Total borrow (USD)' },
  { kind: 'total-liquidity', tab: 'Liquidity', title: 'Total liquidity (USD)' },
];

const RATE_KIND_OPTIONS: HistoryKindOption[] = [
  { kind: 'supply-rate', tab: 'Supply', title: 'Supply rate' },
  { kind: 'borrow-rate', tab: 'Borrow', title: 'Borrow rate' },
];

const AMOUNT_RANGES: LendHistoryRange[] = ['1d', '1w', '1m', '1y', 'all'];
const RATE_RANGES: LendHistoryRange[] = ['1w', '1m', '1y', 'all'];

type MarketHistoryProps = {
  marketId: LendMarketId;
  snapshot: LendMarketSnapshot;
};

/** supply, borrow and liquidity in USD over time; the heading shows the amount of the market stats */
export const AmountHistory = ({ marketId, snapshot }: MarketHistoryProps) => (
  <HistoryCard
    marketId={marketId}
    kindOptions={AMOUNT_KIND_OPTIONS}
    ranges={AMOUNT_RANGES}
    defaultRange="all"
    renderCurrentValue={(kind) => (
      <LoanUsd
        marketId={marketId}
        amount={getMarketAmount(kind, snapshot)}
        isShortened
      />
    )}
    testId="lend-amount-history"
  />
);

/** the supply and borrow rates over time */
export const RateHistory = ({
  marketId,
}: Pick<MarketHistoryProps, 'marketId'>) => (
  <Stack as="section" gap={16}>
    <H2 className={lendStyles.sectionTitle}>Rates</H2>
    <HistoryCard
      marketId={marketId}
      kindOptions={RATE_KIND_OPTIONS}
      ranges={RATE_RANGES}
      defaultRange="1w"
      testId="lend-rate-history"
    />
  </Stack>
);
