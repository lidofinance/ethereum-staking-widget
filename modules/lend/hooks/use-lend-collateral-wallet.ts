import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';

import { BALANCE_READ_META, STRATEGY_EAGER } from 'modules/query';
import { useDappStatus } from 'modules/web3';

import { lendKeys } from '../query-keys';
import { readLendCollateralWallet } from '../reads/collateral-wallet';
import {
  readShownLendMarket,
  useLendMarketReadArgs,
  type LendMarketReadArgs,
} from './use-lend-market';

import type { Address } from 'viem';

/** what the collateral forms need from the wallet, at the block of the market state that is shown */
export const walletLendCollateralWalletQueryOptions = (
  readArgs: LendMarketReadArgs | undefined,
  account: Address | undefined,
) =>
  queryOptions({
    ...STRATEGY_EAGER,
    meta: BALANCE_READ_META,
    queryKey:
      readArgs && account
        ? lendKeys.collateralWallet({
            chainId: readArgs.deployment.chainId,
            account,
            marketId: readArgs.market.marketId,
          })
        : lendKeys.collateralWallet.all,
    queryFn:
      readArgs && account
        ? async ({ client: queryClient }) => {
            const { blockNumber } = await readShownLendMarket(
              queryClient,
              readArgs,
            );
            return readLendCollateralWallet({
              ...readArgs,
              account,
              blockNumber,
            });
          }
        : skipToken,
  });

export const useLendCollateralWallet = (marketSlug: string) => {
  const { address, isDappActive } = useDappStatus();
  const readArgs = useLendMarketReadArgs(marketSlug);

  return useQuery({
    ...walletLendCollateralWalletQueryOptions(readArgs, address),
    enabled: isDappActive,
  });
};
