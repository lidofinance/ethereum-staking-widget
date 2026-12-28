import { FC, PropsWithChildren } from 'react';
import { CookieThemeProvider } from '@lidofinance/lido-app-ui';

import { GlobalStyle } from 'styles';
import { ConfigProvider } from 'config';

import { QueryProvider } from 'modules/query';
import { Web3Provider } from 'modules/web3';

import { AppFlagProvider } from './app-flag';
import { IPFSInfoBoxStatusesProvider } from './ipfs-info-box-statuses';
import { InpageNavigationProvider } from './inpage-navigation';
import { ExternalForbiddenRouteProvider } from './external-forbidden-route';
import { AddressValidationProvider } from './address-validation-provider';
import { LidoAppUiProvider } from './lido-app-ui-provider';

type ProvidersProps = {
  prefetchedManifest?: unknown;
};

export const Providers: FC<PropsWithChildren<ProvidersProps>> = ({
  children,
  prefetchedManifest,
}) => (
  <QueryProvider>
    <AppFlagProvider>
      <ConfigProvider prefetchedManifest={prefetchedManifest}>
        <CookieThemeProvider>
          <GlobalStyle />
          <LidoAppUiProvider>
            <Web3Provider>
              <IPFSInfoBoxStatusesProvider>
                <InpageNavigationProvider>
                  <ExternalForbiddenRouteProvider>
                    <AddressValidationProvider>
                      {children}
                    </AddressValidationProvider>
                  </ExternalForbiddenRouteProvider>
                </InpageNavigationProvider>
              </IPFSInfoBoxStatusesProvider>
            </Web3Provider>
          </LidoAppUiProvider>
        </CookieThemeProvider>
      </ConfigProvider>
    </AppFlagProvider>
  </QueryProvider>
);
