import { useMemo } from 'react';

import { stakingKeys } from 'features/staking/query-keys';

import {
  chainOfTokenIn,
  tokenOfTokenIn,
  useIsLedgerLiveL2Blocked,
  useWalletEnvironment,
  useTxSubmitToolsWithL2,
  withTokenInAA,
  type WalletEnvironment,
  type FormRoutingConfig,
} from '../../utils';

import { resolveWrapRoute } from './registry';
import type { WrapPublicEnvironment, WrapRouteSpec } from './types';

const useWrapPublicEnvironment = (): WrapPublicEnvironment => {
  const isLedgerLiveL2Blocked = useIsLedgerLiveL2Blocked();
  return useMemo(() => ({ isLedgerLiveL2Blocked }), [isLedgerLiveL2Blocked]);
};

/** how the wrap form reaches its routes; see useFormRouting */
export const wrapRouting: FormRoutingConfig<WrapRouteSpec, WalletEnvironment> =
  {
    name: 'wrap',
    feature: 'wrap',
    pairFields: ['tokenIn'],
    resolve: resolveWrapRoute,
    chainOf: chainOfTokenIn,
    tokenOf: tokenOfTokenIn,
    usePublicEnvironment: useWrapPublicEnvironment,
    useWalletEnvironment,
    // L2 routes send with the L2 SDK
    useSubmitTools: useTxSubmitToolsWithL2,
    toWalletDeps: withTokenInAA,
    // stETH is valued 1:1 in ETH: the quote's stETH side is the amount's value
    amountInEth: (_amount, quote) => quote?.stethAmount ?? null,
    // wrapping ETH stakes it
    alsoRefetchAfterSubmit: [stakingKeys.stake.limit.all],
  };
