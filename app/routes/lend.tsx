import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router';

import { useConfig } from 'config';
import { isRouteDisabled } from 'config/external-config/disabled-path';
import { Loader } from 'shared/components/loader';
import {
  isPublishedLendPage,
  lendPath,
  parseLendPath,
} from 'features/lend/routing';
import { lendRouteMeta } from 'features/lend/routing/metadata';
import { lendScreens } from 'features/lend/screens';

import NotFoundPage from './not-found';

export default function LendPage() {
  const { pathname } = useLocation();
  const { externalConfig } = useConfig();
  const page = parseLendPath(pathname);
  if (!page || !isPublishedLendPage(page)) return <NotFoundPage />;
  if (externalConfig.fetchMeta.isPending) return <Loader isLoading />;
  if (isRouteDisabled(pathname, externalConfig)) return <NotFoundPage />;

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
