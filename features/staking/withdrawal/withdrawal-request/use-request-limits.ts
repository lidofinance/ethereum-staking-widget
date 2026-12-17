import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useConfig } from 'wagmi';

import { config } from 'config';
import { TOKENS } from 'consts/tokens';
import { stakingKeys } from 'features/staking/query-keys';

import { useStakeFeatureState } from '../../utils';

import { readRequestLimits } from './withdrawal-routes/routes/request/reads';

/** stETH limits of one withdrawal request */
export const useRequestLimits = () => {
  const queryClient = useQueryClient();
  const wagmiConfig = useConfig();
  const chainId = config.defaultChain;
  const { isDisabled } = useStakeFeatureState('withdrawals');

  return useQuery({
    queryKey: stakingKeys.withdrawal.requestLimits({
      chainId,
      token: TOKENS.steth,
    }),
    queryFn: () =>
      readRequestLimits(queryClient, wagmiConfig, {
        chainId,
        token: TOKENS.steth,
      }),
    staleTime: Infinity,
    // withdrawals off remotely: no reads
    enabled: !isDisabled,
  });
};
