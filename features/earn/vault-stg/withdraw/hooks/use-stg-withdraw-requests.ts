import { queryOptions, useQuery } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';

import { getSTGRedeemQueueContractWSTETH } from '../../contracts';
import { STG_QUERY_SCOPE } from '../../consts';

import type { Address, PublicClient } from 'viem';
import type { WithdrawRequestData } from '../types';

/** the account's strETH withdrawal requests */
const stgWithdrawRequestsQueryOptions = (
  publicClientMainnet: PublicClient,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: [STG_QUERY_SCOPE, 'withdraw-requests-of', { address }] as const,
    queryFn: async () => {
      invariant(address, 'No address provided');

      const redeemQueueContract =
        getSTGRedeemQueueContractWSTETH(publicClientMainnet);

      // Fetch the first 100 requests (see limit). Pagination is not implemented.
      return (await redeemQueueContract.read.requestsOf([
        address, // account
        0n, // offset
        100n, // limit
      ])) as WithdrawRequestData[];
    },
  });

export const useSTGWithdrawRequests = () => {
  const { address, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  return useQuery({
    ...stgWithdrawRequestsQueryOptions(publicClientMainnet, address),
    select: (data) => {
      const claimableRequests = data.filter((item) => item.isClaimable);
      const pendingRequests = data.filter((item) => !item.isClaimable);
      return { requests: data, claimableRequests, pendingRequests };
    },
    enabled: isDappActive && !!address,
  });
};
