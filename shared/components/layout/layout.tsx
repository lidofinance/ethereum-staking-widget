import { Layout as LidoAppLayout, Main } from '@lidofinance/lido-app-ui';

import {
  FloatingActionsProvider,
  FloatingActionsSlot,
} from 'shared/floating-actions';

import { Footer } from './footer/footer';
import { PrivacyNote } from './footer/privacy-note';
import { Header } from './header/header';
import { TestEnvBanner } from './test-env-banner';

import type { PropsWithChildren } from 'react';

/** the app shell, mounted once in _app: a page renders its own `PageContent` */
export const Layout = ({ children }: PropsWithChildren) => (
  <FloatingActionsProvider>
    <LidoAppLayout>
      <TestEnvBanner />
      <Header />
      <Main>{children}</Main>
      <PrivacyNote />
      {/* the floating row stops above the footer */}
      <FloatingActionsSlot />
      <Footer />
    </LidoAppLayout>
  </FloatingActionsProvider>
);
