import type { FC } from 'react';
import Head from 'next/head';
import { PageContent } from '@lidofinance/lido-app-ui';

import { SwapDex, SupportL1AndSwapL2Chains } from 'features/swap';
import { getDefaultStaticProps } from 'utilsApi/get-default-static-props';

const SwapPage: FC = () => {
  return (
    <SupportL1AndSwapL2Chains>
      <PageContent variant="narrow">
        <Head>
          <title>Swap | Lido</title>
        </Head>
        <SwapDex />
      </PageContent>
    </SupportL1AndSwapL2Chains>
  );
};

export const getStaticProps = getDefaultStaticProps('/swap');

export default SwapPage;
