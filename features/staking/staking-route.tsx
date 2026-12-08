import Head from 'next/head';

import { SupportL1AndL2Chains } from 'modules/web3';
import { Layout } from 'shared/v2/layout';

import { FaqProvider, FaqSlot } from './faq';
import {
  LegacyRedirect,
  STAKE_PAGES,
  StakePathProvider,
  type StakePath,
} from './routing';
import { StakingPage } from './staking-page';

type StakingRouteProps = {
  path: StakePath;
};

/** a staking page in its shell: chain set, path context, layout, FAQ slot */
export const StakingRoute = ({ path }: StakingRouteProps) => {
  const { layout, title } = STAKE_PAGES[path];
  return (
    // every Lido chain: routes check their own; around the whole Layout,
    // these providers keep chainId state and cannot nest
    <SupportL1AndL2Chains>
      <StakePathProvider path={path}>
        <FaqProvider>
          <Layout wide={layout === 'wide'} fab={<FaqSlot />}>
            <Head>
              <title>{`${title} | Lido`}</title>
            </Head>
            <StakingPage />
          </Layout>
        </FaqProvider>
      </StakePathProvider>
    </SupportL1AndL2Chains>
  );
};

type LegacyStakingRouteProps = {
  /** the old page's path */
  from: string;
};

/** an old page: the shell while it goes to its page now */
export const LegacyStakingRoute = ({ from }: LegacyStakingRouteProps) => (
  <Layout>
    <LegacyRedirect from={from} />
  </Layout>
);
