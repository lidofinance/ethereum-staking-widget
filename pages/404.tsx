import Head from 'next/head';
import { ErrorPage } from '@lidofinance/lido-app-ui';

const Page404 = () => (
  <>
    <Head>
      <title>Lido | Page Not Found</title>
    </Head>
    <ErrorPage code="404" />
  </>
);

export default Page404;
