import { useQuery } from '@tanstack/react-query';
import { useWatch } from 'react-hook-form';
import { formatEther } from 'viem';

import { STRATEGY_LAZY } from 'modules/query';
import { useDebouncedValue } from 'shared/hooks';
import { FetcherError } from 'utils/fetcherError';
import { standardFetcher } from 'utils/standardFetcher';
import { stakingKeys } from 'features/staking/query-keys';

import { useStakeFeatureState } from '../../utils';

import { getWqApiUrl } from '../requests';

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

/** days until requests for `amount` are finalized, by the chain's WQ API;
 * the amount is debounced */
const useWaitingDays = (amount: bigint | null, chainId: number) => {
  const debouncedAmount = useDebouncedValue(amount, 1000);
  const apiUrl = getWqApiUrl(chainId);
  const { isDisabled } = useStakeFeatureState('withdrawals');
  return useQuery({
    queryKey: stakingKeys.withdrawal.waitingTime({
      chainId,
      amount: debouncedAmount?.toString(),
    }),
    // withdrawals off remotely: no reads
    enabled: !!apiUrl && !isDisabled,
    ...STRATEGY_LAZY,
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
  const { publicInfo: modes } = useWithdrawalRouteState();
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

  const isEstimated = !modes?.isBunker && !modes?.isPaused && hasApi;

  const text = modes?.isBunker
    ? 'Not estimated'
    : !isEstimated || isRejected
      ? '—'
      : `~${days} ${days === 1 ? 'day' : 'days'}`;
  return { text, isLoading: isEstimated && isLoading };
};
