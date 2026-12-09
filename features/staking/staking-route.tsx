import Head from 'next/head';
import { PageContent } from '@lidofinance/lido-app-ui';

import { SupportL1AndL2Chains } from 'modules/web3';

import {
  LegacyRedirect,
  STAKE_PAGES,
  StakePathProvider,
  type StakePath,
} from './routing';
import { StakingPage } from './staking-page';

import type { ReactNode } from 'react';

type StakingRouteProps = {
  path: StakePath;
  /** above the page, e.g. the IPFS build's notices */
  notice?: ReactNode;
};

/** a staking page: chain set, path context, its column */
export const StakingRoute = ({ path, notice }: StakingRouteProps) => {
  const { layout, title } = STAKE_PAGES[path];
  return (
    // every Lido chain: routes check their own
    <SupportL1AndL2Chains>
      <StakePathProvider path={path}>
        <PageContent variant={layout === 'wide' ? 'default' : 'narrow'}>
          <Head>
            <title>{`${title} | Lido`}</title>
          </Head>
          {notice}
          <StakingPage />
        </PageContent>
      </StakePathProvider>
    </SupportL1AndL2Chains>
  );
};

type LegacyStakingRouteProps = {
  /** the old page's path */
  from: string;
};

/** an old page: an empty column while it goes to its page now */
export const LegacyStakingRoute = ({ from }: LegacyStakingRouteProps) => (
  <PageContent variant="narrow">
    <LegacyRedirect from={from} />
  </PageContent>
);
