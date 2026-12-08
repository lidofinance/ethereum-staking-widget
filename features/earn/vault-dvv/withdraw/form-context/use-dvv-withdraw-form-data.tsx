import { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useCurrentValueAwaiter } from 'features/earn/shared/vault-form-ui/use-current-value-awaiter';
import { useDappStatus } from 'modules/web3/hooks/use-dapp-status';
import { ETH_VAULT_QUERY_SCOPE } from 'features/earn/vault-eth/consts';
import { useDVVPosition } from '../../hooks/use-dvv-position';
import { useDVVWithdrawLimit } from '../hooks/use-dvv-withdraw-limit';
import {
  DVVWithdrawalFormAsyncValidationContext,
  DVVWithdrawalFormValidationContext,
} from '../types';
import { DVV_QUERY_SCOPE } from '../../consts';

export const useDVVWithdrawFormData = () => {
  const queryClient = useQueryClient();
  const balanceQuery = useDVVPosition();
  const { isDappActive } = useDappStatus();
  const withdrawLimitQuery = useDVVWithdrawLimit();

  const validationAsyncContextValue = useMemo<
    DVVWithdrawalFormAsyncValidationContext | undefined
  >(() => {
    if (!balanceQuery.data || !withdrawLimitQuery.data) {
      return undefined;
    }

    return {
      balance: balanceQuery.data.sharesBalance,
      isWithdrawalPaused: withdrawLimitQuery.data.isWithdrawalPaused,
    };
  }, [balanceQuery.data, withdrawLimitQuery.data]);

  const asyncContext = useCurrentValueAwaiter(validationAsyncContextValue);

  const validationContext: DVVWithdrawalFormValidationContext = {
    asyncContext,
    isWalletActive: isDappActive,
  };

  const refetchData = useCallback(() => {
    const options = { cancelRefetch: true, throwOnError: false };

    return Promise.all([
      balanceQuery.refetch(options), // refetch all DVV related queries
      queryClient.refetchQueries({ queryKey: [DVV_QUERY_SCOPE] }, options),
      queryClient.refetchQueries(
        { queryKey: [ETH_VAULT_QUERY_SCOPE] },
        options,
      ),
    ]);
  }, [balanceQuery, queryClient]);

  const isLoading = balanceQuery.isLoading;

  const isWithdrawalPaused = withdrawLimitQuery.data?.isWithdrawalPaused;

  return { validationContext, refetchData, isLoading, isWithdrawalPaused };
};
