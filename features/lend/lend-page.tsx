import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router';
import { Stack } from '@lidofinance/lido-app-ui';

import { config, useConfig } from 'config';
import { useDappStatus, useIsLedgerLive } from 'modules/web3';
import { DisabledRouteGuard } from 'providers/external-forbidden-route';
import { Loader } from 'shared/components/loader';

import NotFoundPage from '../../app/routes/not-found';
import { canViewLendPage } from './access';
import { RatesDisclaimer } from './disclaimer';
import { GeoNotice } from './access/geo-notice';
import { requiresRegionCheck } from './access/policy';
import { isPublishedLendPage, parseLendPath } from './routing';
import { LEND_MARKET_IDS, lendPath, type LendPageId } from './routing/pages';
import { Content } from './styles';
import { Catalog } from './catalog';
import { MarketPage } from './market-page';
import { lendRouteMeta } from './seo';

export default function LendPage() {
  const { pathname, search } = useLocation();
  const { externalConfig } = useConfig();
  const { chainId } = useDappStatus();
  const ledger = useIsLedgerLive();
  const page = parseLendPath(pathname);
  if (
    !page ||
    !isPublishedLendPage(page) ||
    chainId !== config.defaultChain ||
    ledger
  )
    return <NotFoundPage />;
  if (externalConfig.fetchMeta.isPending) return <Loader isLoading />;
  const canView = (id: LendPageId) =>
    canViewLendPage(externalConfig.products.lend, id);
  if (
    !canView(page) ||
    new URLSearchParams(search).getAll('lend').includes('disabled')
  ) {
    return <DisabledRouteGuard isDisabled>{null}</DisabledRouteGuard>;
  }

  const { title, description } = lendRouteMeta[lendPath(page)];
  const ids = LEND_MARKET_IDS.filter(canView);
  return (
    <Content $catalog={page === 'catalog'}>
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
      </Helmet>
      <Stack gap={24}>
        {page === 'catalog' ? (
          <Catalog
            ids={ids}
            geoNotice={ids.some(requiresRegionCheck) ? <GeoNotice /> : null}
          />
        ) : (
          <MarketPage key={page} id={page} showCatalog={canView('catalog')} />
        )}
        <RatesDisclaimer />
      </Stack>
    </Content>
  );
}
