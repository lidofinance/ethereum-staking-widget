import { forwardRef } from 'react';
import type { LinkComponentProps } from '@lidofinance/lido-app-ui';

import { LocalLink } from 'shared/components/local-link';

// app-ui links take one href string, but LocalLink needs page params in `query`.
// Move the search part of the href to `query`, so LocalLink keeps the other params.
export const DepositLink = forwardRef<
  HTMLAnchorElement,
  Omit<LinkComponentProps, 'ref'>
>(function DepositLink({ href, ...props }, ref) {
  const [pathname, search = ''] = href.split('?');
  const query = Object.fromEntries(new URLSearchParams(search));

  return <LocalLink {...props} ref={ref} href={pathname} query={query} />;
});
