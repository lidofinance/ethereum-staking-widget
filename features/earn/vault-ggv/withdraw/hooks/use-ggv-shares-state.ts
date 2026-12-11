import invariant from 'tiny-invariant';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { usePublicClient } from 'wagmi';

import { useDappStatus } from 'modules/web3';

import { getGGVTellerContract } from '../../contracts';
import { useGGVAvailable } from '../../hooks/use-ggv-available';
import { GGV_QUERY_SCOPE } from '../../consts';

import type { Address, PublicClient } from 'viem';

export const ggvUserShareStateQueryOptions = (
  publicClient: PublicClient | undefined,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: [GGV_QUERY_SCOPE, 'share-state', { address }] as const,
    queryFn: async () => {
      invariant(publicClient);
      invariant(address);
      const teller = getGGVTellerContract(publicClient);
      const [
        denyFrom,
        denyTo,
        denyOperator,
        permissionedOperator,
        shareUnlockTime,
      ] = await teller.read.beforeTransferData([address]);

      return {
        denyFrom,
        denyTo,
        denyOperator,
        permissionedOperator,
        shareUnlockTime,
      };
    },
  });

export const useGGVUserShareState = () => {
  const { address } = useDappStatus();
  const publicClient = usePublicClient();
  const { isGGVAvailable } = useGGVAvailable();

  return useQuery({
    ...ggvUserShareStateQueryOptions(publicClient, address),
    enabled: !!address && isGGVAvailable,
  });
};
