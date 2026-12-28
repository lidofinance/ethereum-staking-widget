import { skipToken, useQuery } from '@tanstack/react-query';

import { useDappStatus } from 'modules/web3';
import { mellowMetaVaultsKeys } from 'modules/mellow-meta-vaults/query-keys';

import type { AsyncDepositQueueContract } from '../types/contracts';

// Retrieves deposit queue information for a specific token:
// - The latest deposit request for the connected address, including:
//   - Creation timestamp
//   - Amount of assets deposited
//   The deposit request remains in the queue until claimed.
//   Note: The queue contract does not indicate whether the request has been pushed to the vault.
// - Claimable amount of shares (available after the deposit is pushed to the vault).

type UseDepositQueueRequestArgs<DepositToken extends string> = {
  token: DepositToken;
  depositQueue: AsyncDepositQueueContract; // for old requests
};

export const useDepositQueueRequest = <DepositToken extends string>({
  token,
  depositQueue,
}: UseDepositQueueRequestArgs<DepositToken>) => {
  const { address, isDappActive } = useDappStatus();

  const query = useQuery({
    queryKey: address
      ? mellowMetaVaultsKeys.depositRequest({
          depositQueue: depositQueue.address,
          token,
          account: address,
        })
      : mellowMetaVaultsKeys.depositRequest.all,
    queryFn: address
      ? async () => {
          const [depositRequest, claimableShares] = await Promise.all([
            depositQueue.read.requestOf([address]),
            depositQueue.read.claimableOf([address]),
          ] as const);
          return { depositRequest, claimableShares };
        }
      : skipToken,
    enabled: isDappActive,
  });

  const depositRequest =
    query.data && query.data?.depositRequest[0] !== 0n
      ? {
          timestamp: query.data.depositRequest[0],
          assets: query.data.depositRequest[1],
        }
      : undefined;

  const claimableShares = query.data?.claimableShares ?? 0n;

  return {
    isLoading: query.isLoading,
    depositRequest,
    claimableShares,
  };
};
