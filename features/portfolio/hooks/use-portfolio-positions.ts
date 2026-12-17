import { skipToken, useQuery } from '@tanstack/react-query';

import { config } from 'config';
import { STRATEGY_LAZY } from 'modules/query';
import { portfolioKeys } from 'features/portfolio/query-keys';

import { fetchPortfolioPositions } from '../fetchers';
import { withBrowserSnapshot } from '../utils';

import type { Address } from 'viem';

const RECOVERY_INTERVAL_MS = 5 * 60 * 1000;

export const usePortfolioPositions = (address?: Address) =>
  useQuery({
    queryKey: address
      ? portfolioKeys.overview.api.positions({ account: address })
      : portfolioKeys.overview.api.positions.all,
    // IPFS builds have no /api routes
    enabled: !config.ipfsMode,
    ...STRATEGY_LAZY,
    // a refetch may be an upstream call, so only an outage is polled
    refetchInterval: ({ state }) =>
      state.data?.stale || state.status === 'error'
        ? RECOVERY_INTERVAL_MS
        : false,
    retry: 1,
    queryFn: address
      ? () =>
          withBrowserSnapshot('positions', address, () =>
            fetchPortfolioPositions(address),
          )
      : skipToken,
  });
