import { Helmet } from 'react-helmet-async';
import { ErrorPage } from '@lidofinance/lido-app-ui';

import { NOT_FOUND_TITLE } from 'shared/seo';

/** 404; routes render it inline when their params are unknown */
export default function NotFoundPage() {
  return (
    <>
      <Helmet>
        <title>{NOT_FOUND_TITLE}</title>
      </Helmet>
      <ErrorPage code="404" />
    </>
  );
}
