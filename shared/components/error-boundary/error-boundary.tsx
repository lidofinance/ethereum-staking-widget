import { Helmet } from 'react-helmet-async';
import { Button, ErrorPage } from '@lidofinance/lido-app-ui';

export const ErrorBoundaryFallback = () => (
  <>
    <Helmet>
      <title>Lido | Client Side Error</title>
    </Helmet>
    <ErrorPage
      code="500"
      title="Client Side Error"
      description="Something went wrong"
      action={
        <Button size="small" onClick={() => window.location.reload()}>
          Reload page
        </Button>
      }
    />
  </>
);
