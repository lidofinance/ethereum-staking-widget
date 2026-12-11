import { useCallback, useMemo } from 'react';
import { useCurrentValueAwaiter } from 'features/earn/shared/vault-form-ui/use-current-value-awaiter';
import { useQueryClient } from '@tanstack/react-query';

import { useDappStatus } from 'modules/web3';
import { MELLOW_VAULTS_QUERY_SCOPE } from 'modules/mellow-meta-vaults';
import { useEthVaultPosition } from '../../hooks/use-position';
import {
  EthVaultWithdrawFormAsyncValidationContext,
  EthVaultWithdrawFormValidationContext,
} from '../form-context/types';
import { ETH_VAULT_QUERY_SCOPE, ETH_VAULT_TOKEN_SYMBOL } from '../../consts';

export const useEthVaultWithdrawFormData = () => {
  const queryClient = useQueryClient();
  const { isAccountActive } = useDappStatus();
  const { earnethSharesBalance, isLoading } = useEthVaultPosition();

  const asyncValidationContextValue:
    EthVaultWithdrawFormAsyncValidationContext | undefined = useMemo(() => {
    if (earnethSharesBalance == undefined) {
      return undefined;
    }

    return {
      [ETH_VAULT_TOKEN_SYMBOL]: {
        balance: earnethSharesBalance,
      },
    };
  }, [earnethSharesBalance]);

  const asyncContext = useCurrentValueAwaiter(asyncValidationContextValue);

  const validationContext: EthVaultWithdrawFormValidationContext = {
    isWalletActive: isAccountActive,
    asyncContext,
  };

  const refetchData = useCallback(() => {
    const options = { cancelRefetch: true, throwOnError: false };

    return Promise.all([
      // refetch all vault related queries
      queryClient.refetchQueries(
        { queryKey: [ETH_VAULT_QUERY_SCOPE] },
        options,
      ),
      // The form state is not reloading without refetching MELLOW_VAULTS_QUERY_SCOPE because we are using it during queries
      // TODO: think about better state management for vault data to avoid unnecessary queries refetching
      queryClient.refetchQueries(
        { queryKey: [MELLOW_VAULTS_QUERY_SCOPE] },
        options,
      ),
    ]);
  }, [queryClient]);

  return {
    asyncValidationContextValue,
    validationContext,
    isLoading,
    refetchData,
  };
};
