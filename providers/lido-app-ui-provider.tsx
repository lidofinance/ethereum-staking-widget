import type { FC, PropsWithChildren } from 'react';
import { LinkProvider, Toaster } from '@lidofinance/lido-app-ui';

import { LocalLink } from 'shared/components/local-link';

/**
 * App-wide lido-app-ui setup (its styles are imported in _app): what its
 * components need mounted once, e.g. the Toaster that renders toast().
 * In-app hrefs of its links go through LocalLink, so they keep the IPFS
 * hash routing and the embed query (ref, embed, app, theme...).
 */
export const LidoAppUiProvider: FC<PropsWithChildren> = ({ children }) => (
  <LinkProvider component={LocalLink}>
    {children}
    <Toaster />
  </LinkProvider>
);
