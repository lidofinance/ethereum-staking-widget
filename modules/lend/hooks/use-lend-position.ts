import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';

import { STRATEGY_EAGER, readPublicQuery } from 'modules/query';
import { useDappStatus } from 'modules/web3';

import { lendKeys } from '../query-keys';
import { readLendPosition } from '../reads/position';
import {
  publicLendMarketQuery,
  useLendMarketReadArgs,
  type LendMarketReadArgs,
} from './use-lend-market';

import type { Address } from 'viem';

/** the account's position, read at the block of the market state that is shown */
export const walletLendPositionQueryOptions = (
  readArgs: LendMarketReadArgs | undefined,
  account: Address | undefined,
) =>
  queryOptions({
    ...STRATEGY_EAGER,
    queryKey:
      readArgs && account
        ? lendKeys.position({
            chainId: readArgs.deployment.chainId,
            account,
            marketId: readArgs.market.marketId,
          })
        : lendKeys.position.all,
    queryFn:
      readArgs && account
        ? async ({ client: queryClient }) => {
            const marketSnapshot = await readPublicQuery(
              queryClient,
              publicLendMarketQuery(readArgs),
            );
            return readLendPosition(
              readArgs.publicClient,
              readArgs.deployment,
              marketSnapshot,
              account,
            );
          }
        : skipToken,
  });

export const useLendPosition = (marketSlug: string) => {
  const { address, isDappActive } = useDappStatus();
  const readArgs = useLendMarketReadArgs(marketSlug);

  return useQuery({
    ...walletLendPositionQueryOptions(readArgs, address),
    enabled: isDappActive,
  });
};
