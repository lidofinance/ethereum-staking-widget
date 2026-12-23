import { skipToken, useQuery } from '@tanstack/react-query';

import { STRATEGY_IMMUTABLE } from 'modules/query';

import { lendKeys } from '../query-keys';
import { readLendVaultSymbol } from '../reads/vault-symbol';
import { useLendMarketReadArgs } from './use-lend-market';

/** the symbol of the vault share token the lender holds */
export const useLendVaultSymbol = (marketSlug: string) => {
  const readArgs = useLendMarketReadArgs(marketSlug);

  return useQuery({
    ...STRATEGY_IMMUTABLE,
    queryKey: readArgs
      ? lendKeys.vaultSymbol({
          chainId: readArgs.deployment.chainId,
          vault: readArgs.market.vault,
        })
      : lendKeys.vaultSymbol.all,
    queryFn: readArgs
      ? () => readLendVaultSymbol(readArgs.publicClient, readArgs.market.vault)
      : skipToken,
  });
};
