import { IconArrowRight, Skeleton, TokenIcon } from '@lidofinance/lido-app-ui';

import { LocalLink } from 'shared/components/local-link';
import { FormatToken } from 'shared/formatters';

import { LendGeoNotice } from '../components/lend-geo-notice';
import { LoadError } from '../components/load-status';
import { LEND_MARKET_CONTENT } from '../consts';
import { MarketPromo } from '../promo/market-promo';
import { lendPath } from '../routing/pages';
import { formatRatePercent, LEND_DATA_UNAVAILABLE } from '../utils/format';

import styles from './catalog.module.css';

import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import type { LendMarketSnapshot } from 'modules/lend';
import type { LendMarketId } from '../routing/pages';

const TOKEN_ICON_SIZE = 24;

type MarketCardProps = {
  marketId: LendMarketId;
  marketQuery: UseQueryResult<LendMarketSnapshot>;
};

type Metric = { label: string; value: ReactNode; hasTokenIcon?: boolean };

export const MarketCard = ({ marketId, marketQuery }: MarketCardProps) => {
  const { data: snapshot, error, isLoading, refetch } = marketQuery;
  const {
    loanSymbol,
    marketLoanSymbol,
    collateralSymbol,
    requiresRegionCheck,
  } = LEND_MARKET_CONTENT[marketId];
  const loanDecimals = snapshot?.market.loanDecimals;

  const metrics: Metric[] = [
    {
      label: 'Total supply',
      hasTokenIcon: true,
      value: (
        <FormatToken
          fallback={LEND_DATA_UNAVAILABLE}
          amount={snapshot?.totalSupplyAssets}
          decimals={loanDecimals}
          shortened
        />
      ),
    },
    {
      label: 'Lend APY *',
      value: formatRatePercent(snapshot?.rates?.supplyApy),
    },
    {
      label: 'Available Liquidity',
      hasTokenIcon: true,
      value: (
        <FormatToken
          fallback={LEND_DATA_UNAVAILABLE}
          amount={snapshot?.availableLiquidity}
          decimals={loanDecimals}
          shortened
        />
      ),
    },
  ];

  return (
    <MarketPromo
      marketId={marketId}
      layout="catalog"
      actions={
        requiresRegionCheck && (
          <div className={styles.interactive}>
            <LendGeoNotice />
          </div>
        )
      }
    >
      <div className={styles.stats}>
        <div
          className={styles.metrics}
          role="group"
          aria-busy={isLoading}
          aria-label={isLoading ? 'Loading market data' : undefined}
        >
          {metrics.map(({ label, value, hasTokenIcon }) => (
            <div key={label} className={styles.metric}>
              {label}
              <span className={styles.metricValue}>
                {isLoading ? (
                  <Skeleton height={24} width={hasTokenIcon ? 64 : 68} />
                ) : (
                  value
                )}
                {hasTokenIcon && (
                  <TokenIcon
                    token={loanSymbol}
                    width={TOKEN_ICON_SIZE}
                    height={TOKEN_ICON_SIZE}
                  />
                )}
              </span>
            </div>
          ))}
        </div>
        <LocalLink
          className={styles.marketLink}
          href={lendPath(marketId)}
          aria-label={`View ${marketLoanSymbol} | ${collateralSymbol} product`}
        >
          <IconArrowRight
            className={styles.marketLinkIcon}
            width={24}
            height={24}
            aria-hidden="true"
          />
          <span className={styles.marketLinkText}>View product</span>
        </LocalLink>
      </div>
      {error && !snapshot && (
        <div className={styles.interactive}>
          <LoadError onRetry={() => void refetch()} />
        </div>
      )}
    </MarketPromo>
  );
};
