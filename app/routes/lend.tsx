import { useLocation } from 'react-router';
import { PageContent } from '@lidofinance/lido-app-ui';

import { getLendScreen } from 'features/lend';

import NotFoundPage from './not-found';

/** `/lend` and `/lend/markets/:id`; others are a 404 */
export default function LendPage() {
  const { pathname } = useLocation();
  const Screen = getLendScreen(pathname);
  if (!Screen) return <NotFoundPage />;

  return (
    <PageContent>
      <Screen />
    </PageContent>
  );
}
