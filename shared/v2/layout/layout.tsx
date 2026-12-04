import type { PropsWithChildren, ReactNode } from 'react';

import { config } from 'config';
import { IPFSInfoBox } from 'features/ipfs/ipfs-info-box';
import { AmountBanner } from 'shared/banners/amount-banners';
import { Footer, Header, TestEnvBanner } from 'shared/components';

import { PrivacyNote } from './privacy-note';
import { OnlyMobileNav, PageMain } from './styles';

type LayoutProps = PropsWithChildren<{
  /** 1040px instead of 520px, e.g. a table */
  wide?: boolean;
  /** floating action between main and footer, e.g. the FAQ button */
  fab?: ReactNode;
}>;

/** v2 page shell: a centered column, full width with tight spacing on a phone */
export const Layout = ({ wide = false, fab, children }: LayoutProps) => (
  <>
    {/* TODO: v2 test env banner, header and footer */}
    <TestEnvBanner />
    <Header />
    <PageMain $wide={wide}>
      {config.ipfsMode && (
        <OnlyMobileNav>
          <IPFSInfoBox />
        </OnlyMobileNav>
      )}
      {/* TODO: banners wait for their design */}
      <OnlyMobileNav>
        <AmountBanner isDismissible placement="connect_wallet" />
      </OnlyMobileNav>
      {children}
    </PageMain>
    {fab}
    {/* TODO: part of the v2 footer */}
    <PrivacyNote />
    <Footer />
  </>
);
