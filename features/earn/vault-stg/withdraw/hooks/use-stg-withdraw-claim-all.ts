import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import { useTxSubmitTools } from 'shared/transaction-stage-modal';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';

import { useSTGWithdrawRequests } from './use-stg-withdraw-requests';
import { claimSTGWithdrawRequests } from './use-stg-withdraw-claim';

export const useSTGWithdrawClaimAll = (onRetry?: () => void) => {
  const tools = useTxSubmitTools();
  const queryClient = useQueryClient();
  const { data } = useSTGWithdrawRequests();
  const [isClaiming, setIsClaiming] = useState(false);

  const claimableRequests = data?.claimableRequests;

  const withdrawClaimAll = useCallback(async (): Promise<boolean> => {
    invariant(tools, 'needs a connected wallet');
    const requests = claimableRequests ?? [];
    setIsClaiming(true);
    try {
      return await claimSTGWithdrawRequests({
        tools,
        queryClient,
        amount: requests.reduce((sum, request) => sum + request.assets, 0n),
        timestamps: requests.map((request) => Number(request.timestamp)),
        event: MATOMO_EARN_EVENTS_TYPES.strategyWithdrawalClaimAll,
        retry: onRetry,
      });
    } finally {
      setIsClaiming(false);
    }
  }, [tools, queryClient, claimableRequests, onRetry]);

  return { withdrawClaimAll, isClaiming };
};
