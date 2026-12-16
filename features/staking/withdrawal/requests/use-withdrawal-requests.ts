import { skipToken, useQuery } from '@tanstack/react-query';

import { STRATEGY_LAZY } from 'modules/query';
import { useDappStatus, useLidoSDK } from 'modules/web3';
import { stakingKeys } from 'features/staking/query-keys';

import { useStakeFeatureState } from '../../utils';
import { getWQApiUrlByChain } from './wq-api-url';

import type {
  RequestStatus,
  RequestStatusClaimable,
  RequestStatusPending,
} from './types';

// requests shown per kind (pending, ready); more are clamped
const MAX_SHOWN_REQUEST_PER_TYPE = 1024;

export type WithdrawalRequests = NonNullable<
  ReturnType<typeof useWithdrawalRequests>['data']
>;

/**
 * Latest finalization estimate among pending requests: when the last of them
 * is expected to become claimable. Null when there are none, or when any
 * request has no estimate, since the max is unknown then.
 */
const getMaxFinalizationAt = (requests: readonly RequestStatusPending[]) => {
  let max: string | null = null;
  for (const { finalizationAt } of requests) {
    if (!finalizationAt) return null;
    if (!max || Date.parse(finalizationAt) > Date.parse(max)) {
      max = finalizationAt;
    }
  }
  return max;
};

/**
 * the chain requests are read and claimed on: the SDK's, always an L1 (the
 * wallet's when it is on a supported L1, the default chain otherwise)
 */
export const useRequestsChainId = (): number => useLidoSDK().core.chainId;

export const useWithdrawalRequests = () => {
  const { withdraw } = useLidoSDK();
  const chainId = useRequestsChainId();
  const { address } = useDappStatus();
  const { isDisabled } = useStakeFeatureState('claim');

  return useQuery({
    queryKey: address
      ? stakingKeys.withdrawal.requests({ chainId, account: address })
      : stakingKeys.withdrawal.requests.all,
    // claims off remotely: no reads
    enabled: !isDisabled,
    ...STRATEGY_LAZY,
    queryFn: address
      ? async () => {
          const requestIds = await withdraw.views
            .getWithdrawalRequestsIds({ account: address })
            .then((ids) => [...ids].sort((aId, bId) => (aId > bId ? 1 : -1)));

          const STATUS_BATCH_SIZE = 500;
          const requestStatuses = [];

          for (let i = 0; i < requestIds.length; i += STATUS_BATCH_SIZE) {
            const batch = requestIds.slice(i, i + STATUS_BATCH_SIZE);
            const batchStatuses = await withdraw.views.getWithdrawalStatus({
              requestsIds: batch,
            });
            requestStatuses.push(...batchStatuses);
          }

          const claimableRequests: RequestStatus[] = [];
          const pendingRequests: RequestStatusPending[] = [];
          const pendingRequestsIds: bigint[] = [];

          requestStatuses.forEach((request, index) => {
            if (!request.isFinalized) {
              pendingRequestsIds.push(requestIds[index]);
            }
          });

          let wqRequests: { finalizationAt: string; id: string | undefined }[] =
            [];

          if (pendingRequestsIds.length > 0) {
            try {
              const requests =
                await withdraw.waitingTime.getWithdrawalWaitingTimeByRequestIds(
                  {
                    ids: pendingRequestsIds,
                    getCustomApiUrl: getWQApiUrlByChain,
                  },
                );

              wqRequests = requests
                .filter((request) => request?.requestInfo)
                .map((request) => ({
                  id: request.requestInfo.requestId,
                  finalizationAt: request.requestInfo.finalizationAt,
                }));
            } catch (e) {
              console.warn(
                `[useWithdrawalRequests] Failed to fetch request time for requests ids: ${pendingRequestsIds}. Details:`,
                e,
              );
            }
          }

          let pendingAmountOfStETH = 0n;
          let claimableAmountOfStETH = 0n;

          requestStatuses.forEach((request, index) => {
            const id = requestIds[index];
            const req: RequestStatus = {
              ...request,
              finalizationAt: null,
            };

            if (request.isFinalized && !request.isClaimed) {
              claimableRequests.push(req);
              claimableAmountOfStETH += request.amountOfStETH;
            } else if (!request.isFinalized) {
              const r = wqRequests.find((r) => r.id === id.toString());
              pendingRequests.push({
                ...req,
                finalizationAt: r?.finalizationAt ?? null,
                // TODO: the share rate's expected ETH (calcExpectedRequestEth), not 1:1
                expectedEth: req.amountOfStETH,
              });
              pendingAmountOfStETH += request.amountOfStETH;
            }
          });

          // over every pending request, so before clamping
          const maxFinalizationAt = getMaxFinalizationAt(pendingRequests);

          let isClamped =
            claimableRequests.splice(MAX_SHOWN_REQUEST_PER_TYPE).length > 0;
          isClamped ||=
            pendingRequests.splice(MAX_SHOWN_REQUEST_PER_TYPE).length > 0;

          // hints and claimable ETH only for something to claim
          const sortedIds = claimableRequests.map(({ id }) => id);
          const hints =
            sortedIds.length > 0
              ? await withdraw.views.findCheckpointHints({
                  sortedIds,
                  firstIndex: 1n,
                  lastIndex: await withdraw.views.getLastCheckpointIndex(),
                })
              : [];
          const claimableEth =
            sortedIds.length > 0
              ? await withdraw.views.getClaimableEther({ sortedIds, hints })
              : [];

          let claimableAmountOfETH = 0n;

          const sortedClaimableRequests: RequestStatusClaimable[] =
            claimableRequests.map((request, index) => {
              claimableAmountOfETH += claimableEth[index];
              return {
                ...request,
                hint: hints[index],
                claimableEth: claimableEth[index],
              };
            });

          return {
            pendingRequests,
            sortedClaimableRequests,
            pendingCount: pendingRequests.length,
            readyCount: sortedClaimableRequests.length,
            claimedCount: claimableRequests.length,
            pendingAmountOfStETH,
            claimableAmountOfStETH,
            claimableAmountOfETH,
            maxFinalizationAt,
            isClamped,
          };
        }
      : skipToken,
  });
};
