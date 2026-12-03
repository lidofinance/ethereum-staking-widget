import { useMemo } from 'react';

import {
  chainOfTokenIn,
  tokenOfTokenIn,
  useAccountEnvironment,
  useTxSubmitToolsWithL2,
  withTokenInAA,
  type FormRoutingConfig,
} from '../../utils';

import { resolveStakeRoute } from './registry';
import type { StakeAccountEnvironment, StakeRouteSpec } from './types';
import { useGetL2StakeState } from './use-get-l2-stake-state';

/** the account environment, plus per-chain fast stake state */
const useStakeAccountEnvironment = (): StakeAccountEnvironment | null => {
  const environment = useAccountEnvironment();
  const getL2StakeState = useGetL2StakeState();
  return useMemo(
    () => environment && { ...environment, getL2StakeState },
    [environment, getL2StakeState],
  );
};

/** how the stake form reaches its routes; see useFormRouting */
export const stakeRouting: FormRoutingConfig<
  StakeRouteSpec,
  StakeAccountEnvironment
> = {
  name: 'stake',
  feature: 'staking',
  pairFields: ['tokenIn', 'tokenOut'],
  resolve: resolveStakeRoute,
  chainOf: chainOfTokenIn,
  tokenOf: tokenOfTokenIn,
  useEnvironment: useStakeAccountEnvironment,
  useSubmitTools: useTxSubmitToolsWithL2,
  toDeps: withTokenInAA,
};
