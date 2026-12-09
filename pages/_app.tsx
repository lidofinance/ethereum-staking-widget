import { memo } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import type { AppProps } from 'next/app';
import 'nprogress/nprogress.css';
import '@lidofinance/lido-app-ui/index.css';
import Head from 'next/head';

import { ToastContainer } from '@lidofinance/lido-ui';

import { SecurityStatusBanner } from 'features/ipfs';
import { Providers } from 'providers';
import { Layout } from 'shared/components';
import { BackgroundGradient } from 'shared/components/background-gradient';
import { ErrorBoundaryFallback } from 'shared/components/error-boundary';
import { nprogress } from 'utils';
import { AddressValidationFile } from 'utils/address-validation';

// Visualize route changes
nprogress();

const App = (props: AppProps) => {
  const { Component, pageProps } = props;

  return (
    <ErrorBoundary fallbackRender={ErrorBoundaryFallback}>
      <Component {...pageProps} />
    </ErrorBoundary>
  );
};

const MemoApp = memo(App);

const AppWrapper = (
  props: AppProps<{
    ___prefetch_manifest___?: object;
    __validation_file__?: AddressValidationFile;
  }>,
) => {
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
        width={1560}
        height={784}
        style={{
          opacity: 'var(--lido-color-darkThemeOpacity)',
        }}
      />
      <ToastContainer />
      <Layout>
        <MemoApp {...props} />
      </Layout>
      <SecurityStatusBanner />
    </Providers>
  );
};

export default AppWrapper;
