import type { ReactNode } from 'react';
import { Body, H1, Stack } from '@lidofinance/lido-app-ui';

import { useLendMarkets } from '../data/use-lend-market';
import { FeatureList } from '../promo/product-features';
import type { LendMarketId } from '../routing/pages';
import { MarketCard } from './market-card';
import { Header, Markets } from './styles';

type CatalogProps = { ids: readonly LendMarketId[]; geoNotice?: ReactNode };

export const Catalog = ({ ids, geoNotice }: CatalogProps) => {
  const markets = useLendMarkets(ids);
  return (
    <Stack gap={40}>
      <Header>
        <H1>Lido Lend</H1>
        <Body color="secondary">
          Lend and borrow across isolated markets featuring enhanced lender
          protections and transparent parameters and collateral.
        </Body>
      </Header>
      {ids.length === 0 ? (
        <Body>No products available yet.</Body>
      ) : (
        <Markets>
          <Stack gap={24}>
            {ids.map((id, i) => (
              <MarketCard
                key={id}
                id={id}
                market={markets[i]}
                geoNotice={geoNotice}
              />
            ))}
          </Stack>
          <FeatureList />
        </Markets>
      )}
    </Stack>
  );
};
