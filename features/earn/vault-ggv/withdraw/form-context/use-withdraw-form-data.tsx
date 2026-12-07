import { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useCurrentValueAwaiter } from 'features/earn/shared/vault-form-ui/use-current-value-awaiter';
import { useDappStatus } from 'modules/web3';
import { ETH_VAULT_QUERY_SCOPE } from 'features/earn/vault-eth/consts';

import { useGGVPosition } from '../../hooks/use-ggv-position';
import { useGGVBulkWithdrawalState } from '../hooks/use-ggv-bulk-withdrawal-state';

import type {
  GGVWithdrawalFormAsyncValidationContext,
  GGVWithdrawalFormValidationContext,
  GGVWithdrawalState,
} from '../types';
import { useGGVUserShareState } from '../hooks/use-ggv-shares-state';
import { useIsUnlocked } from '../hooks/use-is-unlocked';
import { GGV_QUERY_SCOPE } from '../../consts';

export const useGGVWithdrawFormData = () => {
  const queryClient = useQueryClient();
  const { isDappActive } = useDappStatus();
  const balanceQuery = useGGVPosition();
  const bulkWithdrawalStateQuery = useGGVBulkWithdrawalState();
  const shareStateQuery = useGGVUserShareState();

  const areSharesTimeLocked = useIsUnlocked(
    Number(shareStateQuery.data?.shareUnlockTime ?? 0),
  );

  const {
    data: withdrawalData,
    isLoading: isWithdrawalLoading,
    isError: isWithdrawalError,
  } = bulkWithdrawalStateQuery;
  const { data: shareData, isLoading: isShareLoading } = shareStateQuery;

  const withdrawalState = useMemo<GGVWithdrawalState>(() => {
    if (isWithdrawalLoading || isShareLoading) {
      return {
        isLoading: true,
        reason: null,
        canWithdraw: true,
      };
    }

    // Without the state the limits are unknown, so validation cannot run.
    // A failed refetch keeps the earlier data, so this is only the first read.
    if (isWithdrawalError && !withdrawalData) {
      return {
        isLoading: false,
        reason: 'state-unavailable',
        canWithdraw: false,
      };
    }

    if (withdrawalData?.canWithdraw === false) {
      return {
        isLoading: false,
        reason: withdrawalData.reason,
        canWithdraw: withdrawalData.canWithdraw,
      };
    }

    if (shareData?.denyFrom === true) {
      return {
        isLoading: false,
        reason: 'transfer-from-shares-blocked',
        canWithdraw: false,
      };
    }

    if (areSharesTimeLocked) {
      return {
        isLoading: false,
        reason: 'transfer-from-shares-time-locked',
        canWithdraw: false,
        unlockTime: shareData?.shareUnlockTime
          ? new Date(Number(shareData?.shareUnlockTime) * 1000)
          : undefined,
      };
    }

    return {
      isLoading: false,
      reason: null,
      canWithdraw: true,
    };
  }, [
    isWithdrawalLoading,
    isShareLoading,
    isWithdrawalError,
    withdrawalData,
    shareData,
    areSharesTimeLocked,
  ]);

  const validationAsyncContextValue = useMemo<
    GGVWithdrawalFormAsyncValidationContext | undefined
  >(() => {
    if (!balanceQuery.data || !withdrawalData) {
      return undefined;
    }

    return {
      balance: balanceQuery.data.sharesBalance,
      maxWithdrawal: withdrawalData.withdrawCapacity,
      minWithdrawal: withdrawalData.minimumShares,
    };
  }, [balanceQuery.data, withdrawalData]);

  const asyncContext = useCurrentValueAwaiter(validationAsyncContextValue);

  const validationContext: GGVWithdrawalFormValidationContext = {
    asyncContext,
    isWalletActive: isDappActive,
  };

  const refetchData = useCallback(() => {
    const options = { cancelRefetch: true, throwOnError: false };

    return Promise.all([
      balanceQuery.refetch(options),
      // refetch all GGV related queries
      queryClient.refetchQueries({ queryKey: [GGV_QUERY_SCOPE] }, options),
      queryClient.refetchQueries(
        { queryKey: [ETH_VAULT_QUERY_SCOPE] },
        options,
      ),
    ]);
  }, [balanceQuery, queryClient]);

  return {
    isLoadingFormState: withdrawalState.isLoading,
    bulkWithdrawalStateQuery,
    withdrawalState,
    validationContext,
    refetchData,
  };
};
