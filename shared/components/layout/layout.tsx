import {
  Hidden,
  Layout as LidoAppLayout,
  Main,
  PageContent,
  type PageContentVariant,
} from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { IPFSInfoBox } from 'features/ipfs/ipfs-info-box';
import {
  FloatingActionsProvider,
  FloatingActionsSlot,
} from 'shared/floating-actions';

import { Footer } from './footer/footer';
import { Header } from './header/header';
import { PrivacyNote } from './privacy-note';
import { TestEnvBanner } from './test-env-banner';

import type { PropsWithChildren } from 'react';

type LayoutProps = PropsWithChildren<{
  /** the page column: 1000px by default, 600px narrow */
  containerSize?: PageContentVariant;
}>;

export const Layout = ({ containerSize, children }: LayoutProps) => (
  <FloatingActionsProvider>
    <LidoAppLayout>
      <TestEnvBanner />
      <Header />
      <Main>
        <PageContent variant={containerSize}>
          {config.ipfsMode && (
            // above mobile the header carries it
            <Hidden above="sm" as="div">
              <IPFSInfoBox />
            </Hidden>
          )}
          {children}
        </PageContent>
      </Main>
      <FloatingActionsSlot />
      <PrivacyNote />
      <Footer />
    </LidoAppLayout>
  </FloatingActionsProvider>
);
