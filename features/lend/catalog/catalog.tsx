import { Body, H1, Stack } from '@lidofinance/lido-app-ui';

import { getActiveLendDeployment, useLendMarkets } from 'modules/lend';

import { FeatureList } from '../promo/product-features';
import { getAvailableLendMarketIds } from '../routing';
import { MarketCard } from './market-card';

import lendStyles from '../lend.module.css';
import styles from './catalog.module.css';

/** `/lend`: the markets of the active deployment */
export const Catalog = () => {
  const marketQueries = useLendMarkets();
  const deploymentMarkets = getActiveLendDeployment()?.markets ?? [];
  const marketIds = getAvailableLendMarketIds();

  return (
    <div className={lendStyles.catalog}>
      <header className={styles.header}>
        <H1 className={styles.title}>Lido Lend</H1>
        <Body color="secondary" className={styles.subtitle}>
          Lend and borrow across isolated markets featuring enhanced lender
          protections and transparent parameters and collateral.
        </Body>
      </header>
      {marketIds.length === 0 ? (
        <Body>No products available yet.</Body>
      ) : (
        <div className={styles.markets}>
          <Stack gap={24}>
            {marketIds.map((marketId) => (
              <MarketCard
                key={marketId}
                marketId={marketId}
                // the queries follow the order of the deployment's markets
                marketQuery={
                  marketQueries[
                    deploymentMarkets.findIndex(({ id }) => id === marketId)
                  ]
                }
              />
            ))}
          </Stack>
          <FeatureList />
        </div>
      )}
    </div>
  );
};
