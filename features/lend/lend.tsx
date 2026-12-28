import { Stack } from '@lidofinance/lido-app-ui';

import { Catalog } from './catalog/catalog';
import { RatesDisclaimer } from './components/rates-disclaimer';
import { MarketPage } from './market-page';

import type { LendPageId } from './routing/pages';

type LendProps = { page: LendPageId };

/** the Lend page of a path the router already checked */
export const Lend = ({ page }: LendProps) =>
  page === 'catalog' ? (
    <Stack gap={24}>
      <Catalog />
      <RatesDisclaimer />
    </Stack>
  ) : (
    // a market keeps no state of another one
    <MarketPage key={page} marketId={page} />
  );
