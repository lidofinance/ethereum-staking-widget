import { useMemo } from 'react';

import { stakingKeys } from 'features/staking/query-keys';

import {
  chainOfTokenIn,
  tokenOfTokenIn,
  useWalletEnvironment,
  useTxSubmitToolsWithL2,
  withTokenInAA,
  type WalletEnvironment,
  type FormRoutingConfig,
} from '../../utils';

import { resolveStakeRoute } from './registry';
import type { StakePublicEnvironment, StakeRouteSpec } from './types';
import { useGetL2StakeState } from './use-get-l2-stake-state';

/** per-chain fast stake state, read before connecting too */
const useStakePublicEnvironment = (): StakePublicEnvironment => {
  const getL2StakeState = useGetL2StakeState();
  return useMemo(() => ({ getL2StakeState }), [getL2StakeState]);
};

/** how the stake form reaches its routes; see useFormRouting */
export const stakeRouting: FormRoutingConfig<
  StakeRouteSpec,
  WalletEnvironment
> = {
  name: 'stake',
  feature: 'staking',
  pairFields: ['tokenIn', 'tokenOut'],
  resolve: resolveStakeRoute,
  chainOf: chainOfTokenIn,
  tokenOf: tokenOfTokenIn,
  usePublicEnvironment: useStakePublicEnvironment,
  useWalletEnvironment,
  useSubmitTools: useTxSubmitToolsWithL2,
  toWalletDeps: withTokenInAA,
  alsoRefetchAfterSubmit: [stakingKeys.stake.limit.all],
};
