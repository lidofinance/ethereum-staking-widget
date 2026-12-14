import { useMemo } from 'react';
import { isAddressEqual } from 'viem';
import { useQuery } from '@tanstack/react-query';

import { getTokenAddress } from 'config/networks/token-address';
import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';

import { stgDepositRequestsQueryOptions } from '../../hooks/use-stg-collect';
import { STG_DEPOSIT_TOKENS, type STGDepositTokens } from '../../consts';

export type DepositRequest = {
  createdTimestamp: bigint;
  claimableShares: bigint;
  assets: bigint;
  isClaimable: boolean;
  token: STGDepositTokens;
};

export type DepositRequests = Array<DepositRequest>;

export const useDepositRequests = (): {
  requests: DepositRequest[];
  claimableRequests: DepositRequest[];
  pendingRequests: DepositRequest[];
  totalClaimableStrethShares: bigint;
  isLoading: boolean;
} => {
  const { address, chainId } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const { data: collectedRequests, isLoading: isLoadingCollectedData } =
    useQuery({
      ...stgDepositRequestsQueryOptions(publicClientMainnet, address),
      enabled: !!address,
    });

  return useMemo(() => {
    if (!collectedRequests || collectedRequests.length === 0) {
      return {
        requests: [],
        claimableRequests: [],
        pendingRequests: [],
        totalClaimableStrethShares: 0n,
        isLoading: false,
      };
    }

    const requests = STG_DEPOSIT_TOKENS.map((token) => {
      const tokenAddress = getTokenAddress(chainId, token);
      if (!tokenAddress) return null;

      const collectedRequest = collectedRequests.find((request) =>
        isAddressEqual(request.asset, tokenAddress),
      );

      if (!collectedRequest) return null;

      // Shares for the deposit request become claimable when the request is pushed to the vault.
      // The claimable/pushed deposit request stays in the Deposit Queue until it is claimed.
      // The pushed deposit request has eta == 0n from the Collector contract.
      // Otherwise, the deposit request is considered pending.
      const eta = collectedRequest.eta;
      const isClaimable = eta === 0n;

      return {
        createdTimestamp: collectedRequest.timestamp,
        claimableShares: collectedRequest.shares,
        assets: collectedRequest.assets,
        isClaimable,
        token,
      };
    }).filter((request): request is DepositRequest => !!request);

    const claimableRequests = requests.filter((request) => request.isClaimable);
    const pendingRequests = requests.filter((request) => !request.isClaimable);
    const totalClaimableStrethShares = claimableRequests.reduce(
      (sum, requestData) => sum + (requestData.claimableShares ?? 0n),
      0n,
    );

    return {
      requests,
      claimableRequests,
      pendingRequests,
      totalClaimableStrethShares,
      isLoading: isLoadingCollectedData,
    };
  }, [chainId, collectedRequests, isLoadingCollectedData]);
};
