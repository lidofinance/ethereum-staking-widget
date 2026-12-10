import Head from 'next/head';
import { ErrorPage } from '@lidofinance/lido-app-ui';

const Page500 = () => (
  <>
    <Head>
      <title>Lido | Internal Server Error</title>
    </Head>
    <ErrorPage code="500" />
  </>
);

export default Page500;
