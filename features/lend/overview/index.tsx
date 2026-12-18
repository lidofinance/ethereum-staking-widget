import {
  Divider,
  Skeleton,
  Stack,
  StatItem,
  TokenIcon,
} from '@lidofinance/lido-app-ui';

import type { MarketSnapshot } from 'modules/lend/reads';

import {
  Amount,
  marketTokens,
  ratePercent,
  usdCompact,
  useLoanPrice,
} from '../display';
import { ProductFeatures } from '../promo/product-features';
import type { LendMarketId } from '../routing/pages';
import { Spread } from './rates';
import { Stats, Summary } from './styles';

export const MarketOverview = ({
  id,
  snapshot,
}: {
  id: LendMarketId;
  snapshot?: MarketSnapshot;
}) => {
  const { loan } = marketTokens(id);
  const price = useLoanPrice(id);
  const decimals = snapshot?.market.loanDecimals ?? 0;
  const icon = snapshot && <TokenIcon token={loan} />;
  const loading = <Skeleton width={104} height={28} />;
  const loadingSub = <Skeleton width={64} height={10} />;
  const amount = (value?: bigint) =>
    snapshot ? (
      <Amount value={value} decimals={decimals} symbol={loan} />
    ) : (
      loading
    );
  const sub = (value?: bigint) =>
    snapshot ? usdCompact(value, decimals, price) : loadingSub;
  return (
    <Summary>
      <Stats
        aria-busy={!snapshot}
        role="group"
        aria-label={snapshot ? undefined : 'Loading market data'}
      >
        <StatItem
          label="Total market size"
          icon={icon}
          value={amount(snapshot?.totalSupplyAssets)}
          subValue={sub(snapshot?.totalSupplyAssets)}
        />
        <StatItem
          label="Available Liquidity"
          icon={icon}
          value={amount(snapshot?.availableLiquidity)}
          subValue={sub(snapshot?.availableLiquidity)}
        />
        <StatItem
          label="Lend APY *"
          value={snapshot ? ratePercent(snapshot.rates?.supplyApy) : loading}
        />
        <StatItem
          label="Borrow APY *"
          value={snapshot ? ratePercent(snapshot.rates?.borrowApy) : loading}
          subValue={
            !snapshot ? (
              loadingSub
            ) : (
              <Stack as="span" direction="row" inline gap={4} align="center">
                Net APY:{' '}
                <Spread
                  id={id}
                  label="Net APY"
                  borrow={snapshot.rates?.borrowApy}
                />
              </Stack>
            )
          }
        />
      </Stats>
      <Divider />
      <ProductFeatures />
    </Summary>
  );
};
