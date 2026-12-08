import { useCallback } from 'react';
import { type RefetchOptions, useQueryClient } from '@tanstack/react-query';

import {
  useEthereumBalance,
  useWstethBalance,
  useWethBalance,
} from 'modules/web3';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import { ETH_VAULT_QUERY_SCOPE } from 'features/earn/vault-eth/consts';

import { STG_QUERY_SCOPE, type STGDepositTokens } from '../consts';

// Updates the balances and the vault data after a claim or a cancel
export const useSTGRefetchData = () => {
  const queryClient = useQueryClient();
  const ethBalanceQuery = useEthereumBalance();
  const wstethBalanceQuery = useWstethBalance();
  const wethBalanceQuery = useWethBalance();

  const refetchData = useCallback(
    (token: STGDepositTokens) => {
      const balanceRefetches: Record<
        STGDepositTokens,
        (options: RefetchOptions) => Promise<unknown>
      > = {
        [TOKEN_SYMBOLS.eth]: ethBalanceQuery.refetch,
        [TOKEN_SYMBOLS.wsteth]: wstethBalanceQuery.refetch,
        [TOKEN_SYMBOLS.weth]: wethBalanceQuery.refetch,
      };
      const tokenBalanceRefetch = balanceRefetches[token];

      const options = { cancelRefetch: true, throwOnError: false };

      return Promise.all([
        tokenBalanceRefetch(options),
        // refetch all STG related queries
        queryClient.refetchQueries({ queryKey: [STG_QUERY_SCOPE] }, options),
        queryClient.refetchQueries(
          { queryKey: [ETH_VAULT_QUERY_SCOPE] },
          options,
        ),
      ]);
    },
    [
      queryClient,
      ethBalanceQuery.refetch,
      wethBalanceQuery.refetch,
      wstethBalanceQuery.refetch,
    ],
  );

  return { refetchData };
};
