import { Outlet, useOutletContext } from 'react-router';
import { Helmet } from 'react-helmet-async';

import { SupportL1AndL2Chains } from 'modules/web3';

import { AmountBanner } from './banners';
import { PageContentStyled } from './styles';

import type { PropsWithChildren, ReactNode } from 'react';

type StakingOutletContext = {
  notice?: ReactNode;
};

type StakingLayoutProps = StakingOutletContext;

/** every staking page's route parent: the chain set stays mounted between them */
export const StakingLayout = ({ notice }: StakingLayoutProps) => (
  // every Lido chain: routes check their own
  <SupportL1AndL2Chains>
    <Outlet context={{ notice } satisfies StakingOutletContext} />
  </SupportL1AndL2Chains>
);

type StakingPageProps = PropsWithChildren<{
  /** the document title, before "| Lido" */
  title: string;
  /** a wider column, e.g. for a table */
  isWide?: boolean;
}>;

/** a staking page's column: title, the layout's notice, the amount offer */
export const StakingPage = ({ title, isWide, children }: StakingPageProps) => {
  const { notice } = useOutletContext<StakingOutletContext>();
  return (
    <PageContentStyled variant={isWide ? 'default' : 'narrow'}>
      <Helmet>
        <title>{`${title} | Lido`}</title>
      </Helmet>
      {notice}
      <AmountBanner />
      {children}
    </PageContentStyled>
  );
};
