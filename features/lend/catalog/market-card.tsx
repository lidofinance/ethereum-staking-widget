import type { ReactNode } from 'react';
import { IconArrowRight, Skeleton, TokenIcon } from '@lidofinance/lido-app-ui';

import { requiresRegionCheck } from '../access/policy';
import type { useLendMarkets } from '../data/use-lend-market';
import { Amount, marketTokens, ratePercent } from '../display';
import { LoadError, StaleNotice } from '../load-status';
import { MarketPromo } from '../promo';
import { lendPath, type LendMarketId } from '../routing/pages';
import {
  Interactive,
  MarketLink,
  Metric,
  Metrics,
  Stats,
  Value,
} from './styles';

type MarketCardProps = {
  id: LendMarketId;
  market: ReturnType<typeof useLendMarkets>[number];
  geoNotice?: ReactNode;
};

export const MarketCard = ({ id, market, geoNotice }: MarketCardProps) => {
  const { data, error, refetch, isLoading, isStale } = market;
  const retry = () => void refetch();
  const { loan, wrappedLoan, collateral } = marketTokens(id);
  const amount = (value?: bigint) => (
    <Amount
      value={value}
      decimals={data?.market.loanDecimals ?? 0}
      symbol={loan}
    />
  );
  const stats = [
    ['Total supply', amount(data?.totalSupplyAssets), loan],
    ['Lend APY *', ratePercent(data?.rates?.supplyApy)],
    ['Available Liquidity', amount(data?.availableLiquidity), loan],
  ] as const;
  return (
    <MarketPromo
      id={id}
      catalog
      actions={
        requiresRegionCheck(id) &&
        geoNotice && <Interactive>{geoNotice}</Interactive>
      }
    >
      <Stats>
        <Metrics
          role="group"
          aria-busy={isLoading}
          aria-label={isLoading ? 'Loading market data' : undefined}
        >
          {stats.map(([label, value, icon]) => (
            <Metric key={label}>
              {label}
              <Value>
                {isLoading ? (
                  <Skeleton height={24} width={icon ? 64 : 68} />
                ) : (
                  value
                )}
                {icon && <TokenIcon token={icon} width={24} height={24} />}
              </Value>
            </Metric>
          ))}
        </Metrics>
        <MarketLink
          href={lendPath(id)}
          aria-label={`View ${wrappedLoan} | ${collateral} product`}
        >
          <IconArrowRight width={24} height={24} />
          <span>View product</span>
        </MarketLink>
      </Stats>
      {(error || isStale) && (
        <Interactive>
          {error ? <LoadError retry={retry} /> : <StaleNotice retry={retry} />}
        </Interactive>
      )}
    </MarketPromo>
  );
};
