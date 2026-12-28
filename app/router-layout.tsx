import { useEffect } from 'react';
import {
  Outlet,
  ScrollRestoration,
  useLocation,
  useNavigation,
} from 'react-router';
import { ErrorBoundary } from 'react-error-boundary';
import { Helmet } from 'react-helmet-async';
import nProgress from 'nprogress';

import { config } from 'config';
import { readEmbeddedManifest } from 'config/external-config';
// not from the barrel, which would pull the lazy page into the main chunk
import { useClearSnapshots } from 'features/portfolio/hooks/use-clear-snapshots';
import { QaDebugGate } from 'features/qa-debug';
import { SecurityStatusBanner } from 'features/ipfs';
import { Providers } from 'providers';
import { Layout } from 'shared/components';
import { ErrorBoundaryFallback } from 'shared/components/error-boundary';

import '@lidofinance/lido-app-ui/index.css';
import '@reef-knot/ui-lido/styles.css';

import { NavigationGuard } from './navigation-guard';

nProgress.configure({ showSpinner: false });

// read once: the element does not change after the page load
const embeddedManifest = readEmbeddedManifest();

/** the route-change progress bar */
const NavigationProgress = (): null => {
  const { state } = useNavigation();
  useEffect(() => {
    if (state === 'idle') nProgress.done();
    else nProgress.start();
  }, [state]);
  return null;
};

/** inside the providers: it follows the wallet */
const PortfolioSnapshotsCleanup = (): null => {
  useClearSnapshots();
  return null;
};

/**
 * Root layout inside the router, so providers can use router hooks.
 * The error boundary wraps only the page: the app shell stays on page errors
 */
export default function RouterLayout() {
  const { pathname } = useLocation();
  return (
    <Providers prefetchedManifest={embeddedManifest}>
      <Helmet>
        <meta name="currentChain" content={String(config.defaultChain)} />
      </Helmet>
      <Layout>
        <ErrorBoundary
          fallbackRender={ErrorBoundaryFallback}
          // an error of one page does not stay on the next one
          resetKeys={[pathname]}
        >
          <Outlet />
        </ErrorBoundary>
      </Layout>
      <SecurityStatusBanner />
      <QaDebugGate />
      <PortfolioSnapshotsCleanup />
      <NavigationProgress />
      <NavigationGuard />
      <ScrollRestoration />
    </Providers>
  );
}
