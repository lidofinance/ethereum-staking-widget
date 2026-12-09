import { config } from 'config';
import { IPFSInfoBox } from 'features/ipfs/ipfs-info-box';
import { Footer, Header, TestEnvBanner } from 'shared/components';
import {
  FloatingActionsProvider,
  FloatingActionsSlot,
} from 'shared/floating-actions';

import { PrivacyNote } from './privacy-note';
import { OnlyMobileNav, PageMain } from './styles';

import type { PropsWithChildren } from 'react';

type LayoutProps = PropsWithChildren<{
  /** 1040px instead of 520px, e.g. a table */
  wide?: boolean;
}>;

/** page shell: a centered column, full width with tight spacing on a phone */
export const Layout = ({ wide = false, children }: LayoutProps) => (
  <FloatingActionsProvider>
    {/* TODO: test env banner, header and footer of the new design */}
    <TestEnvBanner />
    <Header />
    <PageMain $wide={wide}>
      {config.ipfsMode && (
        <OnlyMobileNav>
          <IPFSInfoBox />
        </OnlyMobileNav>
      )}
      {children}
    </PageMain>
    <FloatingActionsSlot />
    {/* TODO: part of the footer of the new design */}
    <PrivacyNote />
    <Footer />
  </FloatingActionsProvider>
);
