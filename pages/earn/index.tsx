import Head from 'next/head';
import { PageContent } from '@lidofinance/lido-app-ui';

import { EarnVaultsList } from 'features/earn';
import { getDefaultStaticProps } from 'utilsApi/get-default-static-props';

import type { FC } from 'react';

const PAGE_TITLE = 'Lido Earn';
const PAGE_DESCRIPTION =
  "Deploy ETH and USD stablecoins into DeFi vaults for on-chain yield through the world's leading protocols.";

const Earn: FC = () => {
  return (
    <PageContent>
      <Head>
        <title>{`${PAGE_TITLE} | Lido`}</title>
        <meta name="description" content={PAGE_DESCRIPTION} />
      </Head>
      <EarnVaultsList />
    </PageContent>
  );
};

export const getStaticProps = getDefaultStaticProps('/earn');

export default Earn;
