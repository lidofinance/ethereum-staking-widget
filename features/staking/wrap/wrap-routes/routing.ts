import {
  chainOfTokenIn,
  tokenOfTokenIn,
  useAccountEnvironment,
  useTxSubmitToolsWithL2,
  withTokenInAA,
  type AccountEnvironment,
  type FormRoutingConfig,
} from '../../utils';

import { resolveWrapRoute } from './registry';
import type { WrapRouteSpec } from './types';

/** how the wrap form reaches its routes; see useFormRouting */
export const wrapRouting: FormRoutingConfig<WrapRouteSpec, AccountEnvironment> =
  {
    name: 'wrap',
    feature: 'wrap',
    pairFields: ['tokenIn'],
    resolve: resolveWrapRoute,
    chainOf: chainOfTokenIn,
    tokenOf: tokenOfTokenIn,
    useEnvironment: useAccountEnvironment,
    // L2 routes send with the L2 SDK
    useSubmitTools: useTxSubmitToolsWithL2,
    toDeps: withTokenInAA,
    // stETH is valued 1:1 in ETH: the quote's stETH side is the amount's value
    amountInEth: (_amount, quote) => quote?.stethAmount ?? null,
  };
