import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';

import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import { earnKeys } from 'features/earn/query-keys';

import { getSTGRedeemQueueContractWSTETH } from '../../contracts';

import type { Address, PublicClient } from 'viem';
import type { WithdrawRequestData } from '../types';

/** the account's strETH withdrawal requests */
const stgWithdrawRequestsQueryOptions = (
  publicClientMainnet: PublicClient,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: address
      ? earnKeys.stg.withdrawRequests({ account: address })
      : earnKeys.stg.withdrawRequests.all,
    queryFn: address
      ? async () => {
          const redeemQueueContract =
            getSTGRedeemQueueContractWSTETH(publicClientMainnet);

          // Fetch the first 100 requests (see limit). Pagination is not implemented.
          return (await redeemQueueContract.read.requestsOf([
            address, // account
            0n, // offset
            100n, // limit
          ])) as WithdrawRequestData[];
        }
      : skipToken,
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
    enabled: isDappActive,
  });
};
