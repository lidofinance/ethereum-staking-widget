import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';

import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import { earnKeys } from 'features/earn/query-keys';

import { getGGVTellerContract } from '../../contracts';
import { useGGVAvailable } from '../../hooks/use-ggv-available';

import type { Address, PublicClient } from 'viem';

export const ggvUserShareStateQueryOptions = (
  publicClientMainnet: PublicClient,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: address
      ? earnKeys.ggv.shareState({ account: address })
      : earnKeys.ggv.shareState.all,
    queryFn: address
      ? async () => {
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
        }
      : skipToken,
  });

export const useGGVUserShareState = () => {
  const { address } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  const { isGGVAvailable } = useGGVAvailable();

  return useQuery({
    ...ggvUserShareStateQueryOptions(publicClientMainnet, address),
    enabled: isGGVAvailable,
  });
};
