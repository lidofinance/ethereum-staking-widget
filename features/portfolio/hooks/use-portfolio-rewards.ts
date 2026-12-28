import { skipToken, useQuery } from '@tanstack/react-query';

import { config } from 'config';
import { STRATEGY_CONSTANT } from 'modules/query';
import { portfolioKeys } from 'features/portfolio/query-keys';

import { fetchPortfolioRewards } from '../fetchers';
import { withBrowserSnapshot } from '../utils';

import type { Address } from 'viem';

export const usePortfolioRewards = (address?: Address) =>
  useQuery({
    queryKey: address
      ? portfolioKeys.overview.api.rewards({ account: address })
      : portfolioKeys.overview.api.rewards.all,
    // IPFS builds have no /api routes
    enabled: !config.ipfsMode,
    ...STRATEGY_CONSTANT,
    // the server keeps rewards for hours; a poll would only cost upstream calls
    refetchInterval: false,
    retry: 1,
    queryFn: address
      ? () =>
          withBrowserSnapshot('rewards', address, () =>
            fetchPortfolioRewards(address),
          )
      : skipToken,
  });
