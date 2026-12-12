import { Helmet } from 'react-helmet-async';
import { PageContent } from '@lidofinance/lido-app-ui';

import {
  Portfolio,
  isPortfolioSlug,
  usePortfolioSlug,
} from 'features/portfolio';

import NotFoundPage from './not-found';

/** `/portfolio`, `/portfolio/activity`, `/portfolio/token/:id`; others are a 404 */
export default function PortfolioPage() {
  const slug = usePortfolioSlug();
  if (!isPortfolioSlug(slug)) return <NotFoundPage />;

  return (
    <PageContent>
      <Helmet>
        <title>Portfolio | Lido</title>
        <meta
          name="description"
          content="Track your Lido positions and other holdings in one place."
        />
      </Helmet>
      <Portfolio />
    </PageContent>
  );
}
