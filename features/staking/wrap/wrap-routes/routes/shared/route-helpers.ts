import type { QueryKey } from '@tanstack/react-query';

import type { WrapRouteDeps } from '../../types';

/** a wrap route's context key deps: tokenIn, the account and AA */
export const routeContextKeyDeps = ({
  tokenIn,
  account,
  isAA,
}: WrapRouteDeps): QueryKey => [{ tokenIn, account, isAA }];
