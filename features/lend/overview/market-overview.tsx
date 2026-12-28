import { Divider, Stack, StatItem, TokenIcon } from '@lidofinance/lido-app-ui';

import { FormatToken } from 'shared/formatters';

import { LoanUsd } from '../components/loan-usd';
import { LEND_MARKET_CONTENT } from '../consts';
import { ProductFeatures } from '../promo/product-features';
import { formatRatePercent, LEND_DATA_UNAVAILABLE } from '../utils/format';
import { Spread } from './spread';

import styles from './overview.module.css';

import type { LendMarketSnapshot } from 'modules/lend';
import type { LendMarketId } from '../routing/pages';

type MarketOverviewProps = {
  marketId: LendMarketId;
  // undefined while the market loads
  snapshot: LendMarketSnapshot | undefined;
};

/** the market's size, liquidity and rates */
export const MarketOverview = ({ marketId, snapshot }: MarketOverviewProps) => {
  const { loanSymbol } = LEND_MARKET_CONTENT[marketId];
  const isLoading = !snapshot;
  const loanDecimals = snapshot?.market.loanDecimals;
  const loanIcon = <TokenIcon token={loanSymbol} />;

  return (
    <div className={styles.summary}>
      <div className={styles.stats}>
        <StatItem
          className={styles.stat}
          label="Total market size"
          icon={loanIcon}
          loading={isLoading}
          value={
            <FormatToken
              fallback={LEND_DATA_UNAVAILABLE}
              amount={snapshot?.totalSupplyAssets}
              decimals={loanDecimals}
              shortened
            />
          }
          subValue={
            <LoanUsd
              marketId={marketId}
              amount={snapshot?.totalSupplyAssets}
              isShortened
            />
          }
        />
        <StatItem
          className={styles.stat}
          label="Available Liquidity"
          icon={loanIcon}
          loading={isLoading}
          value={
            <FormatToken
              fallback={LEND_DATA_UNAVAILABLE}
              amount={snapshot?.availableLiquidity}
              decimals={loanDecimals}
              shortened
            />
          }
          subValue={
            <LoanUsd
              marketId={marketId}
              amount={snapshot?.availableLiquidity}
              isShortened
            />
          }
        />
        <StatItem
          className={styles.stat}
          label="Lend APY *"
          loading={isLoading}
          value={formatRatePercent(snapshot?.rates?.supplyApy)}
        />
        <StatItem
          className={styles.stat}
          label="Borrow APY *"
          loading={isLoading}
          value={formatRatePercent(snapshot?.rates?.borrowApy)}
          subValue={
            <Stack as="span" direction="row" inline gap={4} align="center">
              Net APY:{' '}
              <Spread
                marketId={marketId}
                kind="netApy"
                borrowApy={snapshot?.rates?.borrowApy}
              />
            </Stack>
          }
        />
      </div>
      <Divider />
      <ProductFeatures />
    </div>
  );
};
