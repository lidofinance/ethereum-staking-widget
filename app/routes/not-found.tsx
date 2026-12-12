import { Helmet } from 'react-helmet-async';
import { ErrorPage } from '@lidofinance/lido-app-ui';

/** 404; routes render it inline when their params are unknown */
export default function NotFoundPage() {
  return (
    <>
      <Helmet>
        <title>Lido | Page Not Found</title>
      </Helmet>
      <ErrorPage code="404" />
    </>
  );
}
