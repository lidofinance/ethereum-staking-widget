import { skipToken, useQuery } from '@tanstack/react-query';

import { useDappStatus } from 'modules/web3';
import { mellowMetaVaultsKeys } from 'modules/mellow-meta-vaults/query-keys';

import type { AsyncRedeemQueueContract } from '../types/contracts';
import type { WithdrawRequestData } from '../types/withdraw-request-data';

type UseWithdrawRequestsArgs = {
  redeemQueue: AsyncRedeemQueueContract;
};

export const useWithdrawRequests = ({
  redeemQueue,
}: UseWithdrawRequestsArgs) => {
  const { address, isDappActive } = useDappStatus();

  return useQuery({
    queryKey: address
      ? mellowMetaVaultsKeys.withdrawRequests({
          redeemQueue: redeemQueue.address,
          account: address,
        })
      : mellowMetaVaultsKeys.withdrawRequests.all,
    queryFn: address
      ? async () => {
          // Fetch the first 100 requests (see limit). Pagination is not implemented.
          const requests = (await redeemQueue.read.requestsOf([
            address, // account
            0n, // offset
            100n, // limit
          ])) as WithdrawRequestData[];

          return requests;
        }
      : skipToken,
    select: (data) => {
      const claimableRequests =
        data.filter((item) => item.isClaimable === true) || [];
      const pendingRequests =
        data.filter((item) => item.isClaimable === false) || [];
      return { requests: data, claimableRequests, pendingRequests };
    },
    enabled: isDappActive,
  });
};
