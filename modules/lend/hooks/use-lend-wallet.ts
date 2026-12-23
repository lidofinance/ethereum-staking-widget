import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';

import {
  BALANCE_READ_META,
  STRATEGY_EAGER,
  readPublicQuery,
} from 'modules/query';
import { useDappStatus } from 'modules/web3';

import { lendKeys } from '../query-keys';
import { readLendWallet } from '../reads/wallet';
import {
  publicLendMarketQuery,
  useLendMarketReadArgs,
  type LendMarketReadArgs,
} from './use-lend-market';

import type { Address } from 'viem';

/** what the forms need from the wallet, read at the block of the market state that is shown */
export const walletLendWalletQueryOptions = (
  readArgs: LendMarketReadArgs | undefined,
  account: Address | undefined,
) =>
  queryOptions({
    ...STRATEGY_EAGER,
    meta: BALANCE_READ_META,
    queryKey:
      readArgs && account
        ? lendKeys.wallet({
            chainId: readArgs.deployment.chainId,
            account,
            marketId: readArgs.market.marketId,
          })
        : lendKeys.wallet.all,
    queryFn:
      readArgs && account
        ? async ({ client: queryClient }) => {
            // The market cache gives the block, so the polls of the page
            // share one market read. A Lend transaction marks the market
            // stale, and this then reads it again.
            const { blockNumber } = await readPublicQuery(
              queryClient,
              publicLendMarketQuery(readArgs),
            );
            return readLendWallet({ ...readArgs, account, blockNumber });
          }
        : skipToken,
  });

export const useLendWallet = (marketSlug: string) => {
  const { address, isDappActive } = useDappStatus();
  const readArgs = useLendMarketReadArgs(marketSlug);

  return useQuery({
    ...walletLendWalletQueryOptions(readArgs, address),
    enabled: isDappActive,
  });
};
