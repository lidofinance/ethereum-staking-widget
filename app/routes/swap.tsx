import { Helmet } from 'react-helmet-async';
import { PageContent } from '@lidofinance/lido-app-ui';

import { SwapDex, SupportL1AndSwapL2Chains } from 'features/swap';
import { SWAP_DESCRIPTION } from 'shared/seo';

/** `/swap` */
export default function SwapPage() {
  return (
    <SupportL1AndSwapL2Chains>
      <PageContent variant="narrow">
        <Helmet>
          <title>Swap | Lido</title>
          <meta name="description" content={SWAP_DESCRIPTION} />
        </Helmet>
        <SwapDex />
      </PageContent>
    </SupportL1AndSwapL2Chains>
  );
}
