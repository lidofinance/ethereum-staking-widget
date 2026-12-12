import { Helmet } from 'react-helmet-async';

import { SupportL1AndL2Chains } from 'modules/web3';

import { STAKE_PAGES, StakePathProvider, type StakePath } from './routing';
import { StakingPage } from './staking-page';
import { PageContentStyled } from './styles';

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
        <PageContentStyled variant={layout === 'wide' ? 'default' : 'narrow'}>
          <Helmet>
            <title>{`${title} | Lido`}</title>
          </Helmet>
          {notice}
          <StakingPage />
        </PageContentStyled>
      </StakePathProvider>
    </SupportL1AndL2Chains>
  );
};
