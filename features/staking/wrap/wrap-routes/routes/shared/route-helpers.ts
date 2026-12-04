import type { QueryKey } from '@tanstack/react-query';

import type { WrapWalletDeps } from '../../types';

/** a wrap route's context key deps: tokenIn, the account and AA */
export const routeContextKeyDeps = ({
  tokenIn,
  account,
  isAA,
}: WrapWalletDeps): QueryKey => [{ tokenIn, account, isAA }];
