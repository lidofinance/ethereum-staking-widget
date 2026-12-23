import { skipToken, useQuery } from '@tanstack/react-query';

import { STRATEGY_EAGER, readPublicQuery } from 'modules/query';

import { lendKeys } from '../query-keys';
import { readLendRateModel } from '../reads/rate-model';
import {
  publicLendMarketQuery,
  useLendMarketReadArgs,
} from './use-lend-market';

/** the rate curve, read at the block of the market state that is shown */
export const useLendRateModel = (marketSlug: string) => {
  const readArgs = useLendMarketReadArgs(marketSlug);

  return useQuery({
    ...STRATEGY_EAGER,
    queryKey: readArgs
      ? lendKeys.rateModel({
          chainId: readArgs.deployment.chainId,
          marketId: readArgs.market.marketId,
        })
      : lendKeys.rateModel.all,
    queryFn: readArgs
      ? async ({ client: queryClient }) => {
          const marketSnapshot = await readPublicQuery(
            queryClient,
            publicLendMarketQuery(readArgs),
          );
          return readLendRateModel(readArgs.publicClient, marketSnapshot);
        }
      : skipToken,
  });
};
