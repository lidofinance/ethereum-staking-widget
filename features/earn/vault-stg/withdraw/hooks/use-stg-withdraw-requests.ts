import { useQuery } from '@tanstack/react-query';
import { usePublicClient } from 'wagmi';
import invariant from 'tiny-invariant';

import { useDappStatus } from 'modules/web3';
import { getSTGRedeemQueueContractWSTETH } from '../../contracts';
import type { WithdrawRequestData } from '../types';
import { STG_QUERY_SCOPE } from '../../consts';

export const useSTGWithdrawRequests = () => {
  const { address, isDappActive } = useDappStatus();
  const publicClient = usePublicClient();

  const isEnabled = isDappActive && !!address;

  return useQuery({
    queryKey: [STG_QUERY_SCOPE, 'withdraw-requests-of', { address }] as const,
    queryFn: async () => {
      invariant(address, 'No address provided');
      invariant(publicClient, 'Public client is not available');

      const redeemQueueContract = getSTGRedeemQueueContractWSTETH(publicClient);

      // Fetch the first 100 requests (see limit). Pagination is not implemented.
      const requests = (await redeemQueueContract.read.requestsOf([
        address, // account
        0n, // offset
        100n, // limit
      ])) as WithdrawRequestData[];

      return requests;
    },
    select: (data) => {
      const claimableRequests =
        data.filter((item) => item.isClaimable === true) || [];
      const pendingRequests =
        data.filter((item) => item.isClaimable === false) || [];
      return { requests: data, claimableRequests, pendingRequests };
    },
    enabled: isEnabled,
  });
};
