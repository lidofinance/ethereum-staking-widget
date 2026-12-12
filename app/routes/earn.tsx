import { Helmet } from 'react-helmet-async';
import { PageContent } from '@lidofinance/lido-app-ui';

import { EarnVaultsList } from 'features/earn';

const PAGE_TITLE = 'Lido Earn';
const PAGE_DESCRIPTION =
  "Deploy ETH and USD stablecoins into DeFi vaults for on-chain yield through the world's leading protocols.";

/** `/earn` */
export default function EarnPage() {
  return (
    <PageContent>
      <Helmet>
        <title>{`${PAGE_TITLE} | Lido`}</title>
        <meta name="description" content={PAGE_DESCRIPTION} />
      </Helmet>
      <EarnVaultsList />
    </PageContent>
  );
}
