import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router';

import { useConfig } from 'config';
import { DisabledRouteGuard } from 'providers/external-forbidden-route';
import { Loader } from 'shared/components/loader';
import { lendPath } from 'shared/lend-pages';
import { lendRouteMeta } from 'shared/lend-route-meta';

import NotFoundPage from '../../app/routes/not-found';
import { canViewLendPage } from './access';
import { isPublishedLendPage, parseLendPath } from './routing';
import { lendScreens } from './screens';

export default function LendPage() {
  const { pathname } = useLocation();
  const { externalConfig } = useConfig();
  const page = parseLendPath(pathname);
  if (!page || !isPublishedLendPage(page)) return <NotFoundPage />;
  if (externalConfig.fetchMeta.isPending) return <Loader isLoading />;
  if (!canViewLendPage(externalConfig.products.lend, page)) {
    return <DisabledRouteGuard isDisabled>{null}</DisabledRouteGuard>;
  }

  const Screen = lendScreens[page];
  if (!Screen) return <NotFoundPage />;
  const { title, description } = lendRouteMeta[lendPath(page)];
  return (
    <>
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
      </Helmet>
      <Screen />
    </>
  );
}
