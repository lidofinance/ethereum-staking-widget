import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router';
import { PageContent } from '@lidofinance/lido-app-ui';

import {
  Lend,
  getLendPage,
  getLendPageClassName,
  getLendPageMeta,
} from 'features/lend';

import NotFoundPage from './not-found';

/** `/lend` and `/lend/markets/:id`; others are a 404 */
export default function LendPage() {
  const { pathname } = useLocation();
  const page = getLendPage(pathname);
  if (!page) return <NotFoundPage />;

  const { title, description } = getLendPageMeta(page);

  return (
    <PageContent className={getLendPageClassName(page)}>
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
      </Helmet>
      <Lend page={page} />
    </PageContent>
  );
}
