import Head from 'next/head';
import { Button, ErrorPage } from '@lidofinance/lido-app-ui';

export const ErrorBoundaryFallback = () => (
  <>
    <Head>
      <title>Lido | Client Side Error</title>
    </Head>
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
