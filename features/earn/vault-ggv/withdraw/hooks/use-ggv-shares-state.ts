import { queryOptions, useQuery } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';

import { getGGVTellerContract } from '../../contracts';
import { useGGVAvailable } from '../../hooks/use-ggv-available';
import { GGV_QUERY_SCOPE } from '../../consts';

import type { Address, PublicClient } from 'viem';

export const ggvUserShareStateQueryOptions = (
  publicClientMainnet: PublicClient,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: [GGV_QUERY_SCOPE, 'share-state', { address }] as const,
    queryFn: async () => {
      invariant(address);
      const teller = getGGVTellerContract(publicClientMainnet);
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
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  const { isGGVAvailable } = useGGVAvailable();

  return useQuery({
    ...ggvUserShareStateQueryOptions(publicClientMainnet, address),
    enabled: !!address && isGGVAvailable,
  });
};
