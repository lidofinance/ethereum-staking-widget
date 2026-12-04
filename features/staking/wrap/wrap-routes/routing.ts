import {
  chainOfTokenIn,
  tokenOfTokenIn,
  useNoPublicEnvironment,
  useWalletEnvironment,
  useTxSubmitToolsWithL2,
  withTokenInAA,
  type WalletEnvironment,
  type FormRoutingConfig,
} from '../../utils';

import { resolveWrapRoute } from './registry';
import type { WrapRouteSpec } from './types';

/** how the wrap form reaches its routes; see useFormRouting */
export const wrapRouting: FormRoutingConfig<WrapRouteSpec, WalletEnvironment> =
  {
    name: 'wrap',
    feature: 'wrap',
    pairFields: ['tokenIn'],
    resolve: resolveWrapRoute,
    chainOf: chainOfTokenIn,
    tokenOf: tokenOfTokenIn,
    usePublicEnvironment: useNoPublicEnvironment,
    useWalletEnvironment,
    // L2 routes send with the L2 SDK
    useSubmitTools: useTxSubmitToolsWithL2,
    toWalletDeps: withTokenInAA,
    // stETH is valued 1:1 in ETH: the quote's stETH side is the amount's value
    amountInEth: (_amount, quote) => quote?.stethAmount ?? null,
  };
