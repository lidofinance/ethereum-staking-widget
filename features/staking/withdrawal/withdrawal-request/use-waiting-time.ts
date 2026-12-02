import { useQuery } from '@tanstack/react-query';
import { useWatch } from 'react-hook-form';
import { formatEther } from 'viem';
import { WQ_API_URLS } from '@lidofinance/lido-ethereum-sdk/common';

import { config } from 'config';
import { STRATEGY_EAGER } from 'consts/react-query-strategies';
import { useDebouncedValue } from 'shared/hooks';
import { FetcherError } from 'utils/fetcherError';
import { standardFetcher } from 'utils/standardFetcher';

import {
  useWithdrawalFormContext,
  useWithdrawalRouteState,
} from './withdrawal-form-context';

// the estimate when the API has none
const DEFAULT_DAYS = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

type RequestTimeDto = {
  requestInfo: { finalizationIn: number; finalizationAt: string };
  nextCalculationAt: string;
};

/** a chain's WQ API: the app's own on the default chain, the SDK's known
 * one elsewhere (testnets), none otherwise */
const getWqApiUrl = (chainId: number): string | undefined =>
  chainId === config.defaultChain
    ? config.wqAPIBasePath
    : WQ_API_URLS[chainId as keyof typeof WQ_API_URLS];

/** days until requests for `amount` are finalized, by the chain's WQ API;
 * the amount is debounced */
const useWaitingDays = (amount: bigint | null, chainId: number) => {
  const debouncedAmount = useDebouncedValue(amount, 1000);
  const apiUrl = getWqApiUrl(chainId);
  return useQuery({
    queryKey: [
      'staking',
      'withdrawal-waiting-time',
      chainId,
      debouncedAmount?.toString(),
    ],
    enabled: !!apiUrl,
    ...STRATEGY_EAGER,
    queryFn: () => {
      const query = debouncedAmount
        ? `?amount=${formatEther(debouncedAmount)}`
        : '';
      return standardFetcher<RequestTimeDto>(
        `${apiUrl}/v2/request-time/calculate${query}`,
      );
    },
    select: ({ requestInfo }) =>
      requestInfo?.finalizationIn
        ? Math.ceil(requestInfo.finalizationIn / DAY_MS)
        : DEFAULT_DAYS,
    // a rejected amount is no outage
    retry: (count, error) =>
      !(error instanceof FetcherError && error.status === 400) && count < 3,
  });
};

/**
 * The wait for `amount`, e.g. "~5 days"; "Not estimated" in bunker mode,
 * "—" while paused, rejected or without an API. Loading until the API
 * answers for the amount
 */
export const useWaitingTime = (amount: bigint | null) => {
  const { info } = useWithdrawalRouteState();
  const { control } = useWithdrawalFormContext();
  // the queue of the picked token's chain
  const { chainId } = useWatch({ control, name: 'tokenIn' });
  const {
    data: days = DEFAULT_DAYS,
    error,
    isLoading,
  } = useWaitingDays(amount, chainId);
  const isRejected = error instanceof FetcherError && error.status < 500;
  const hasApi = !!getWqApiUrl(chainId);

  const isEstimated = !info?.isBunker && !info?.isPaused && hasApi;

  const text = info?.isBunker
    ? 'Not estimated'
    : !isEstimated || isRejected
      ? '—'
      : `~${days} ${days === 1 ? 'day' : 'days'}`;
  return { text, isLoading: isEstimated && isLoading };
};
