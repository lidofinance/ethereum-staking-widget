import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';

import {
  BALANCE_READ_META,
  STRATEGY_EAGER,
  readFreshPublicQuery,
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
            // a read after a transaction must not take the block before it
            const { blockNumber } = await readFreshPublicQuery(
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
