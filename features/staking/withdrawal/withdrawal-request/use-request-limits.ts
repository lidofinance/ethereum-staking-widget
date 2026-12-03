import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useConfig } from 'wagmi';

import { config } from 'config';
import { TOKENS } from 'consts/tokens';

import { readRequestLimits } from './withdrawal-routes/routes/request/reads';

/** stETH limits of one withdrawal request */
export const useRequestLimits = () => {
  const queryClient = useQueryClient();
  const wagmiConfig = useConfig();
  const chainId = config.defaultChain;

  return useQuery({
    queryKey: ['staking', 'withdrawal-request-limits-steth', chainId],
    queryFn: () =>
      readRequestLimits(queryClient, wagmiConfig, {
        chainId,
        token: TOKENS.steth,
      }),
    staleTime: Infinity,
  });
};
