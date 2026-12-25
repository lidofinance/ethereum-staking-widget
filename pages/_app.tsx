import { memo } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import type { AppProps } from 'next/app';
import 'nprogress/nprogress.css';
import '@lidofinance/lido-app-ui/index.css';
import Head from 'next/head';

import { ToastContainer } from '@lidofinance/lido-ui';

import { SecurityStatusBanner } from 'features/ipfs';
import { Providers } from 'providers';
import { BackgroundGradient } from 'shared/components/background-gradient';
import { ErrorBoundaryFallback } from 'shared/components/error-boundary';
import {
  WinterTheme,
  WinterThemeProvider,
} from 'shared/components/winter-theme';
import { nprogress } from 'utils';
import { AddressValidationFile } from 'utils/address-validation';

// Visualize route changes
nprogress();

const App = (props: AppProps) => {
  const { Component, pageProps } = props;

  return (
    <ErrorBoundary fallbackRender={ErrorBoundaryFallback}>
      {/* Above the page, so the decor stays mounted when the page changes.
          Inside the boundary, so the error screen shows without the decor. */}
      <WinterThemeProvider>
        <WinterTheme />
        <Component {...pageProps} />
      </WinterThemeProvider>
    </ErrorBoundary>
  );
};

const MemoApp = memo(App);

const AppWrapper = (
  props: AppProps<{
    ___prefetch_manifest___?: object;
    __validation_file__?: AddressValidationFile;
  }>,
): JSX.Element => {
  return (
    <Providers
      prefetchedManifest={props.pageProps?.___prefetch_manifest___}
      validationFile={props.pageProps?.__validation_file__}
    >
      {/* see https://nextjs.org/docs/messages/no-document-viewport-meta */}
      <Head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no"
        />
      </Head>
      <BackgroundGradient
        data-background-gradient
        width={1560}
        height={784}
        style={{
          opacity: 'var(--lido-color-darkThemeOpacity)',
        }}
      />
      <ToastContainer />
      <MemoApp {...props} />
      <SecurityStatusBanner />
    </Providers>
  );
};

export default AppWrapper;
