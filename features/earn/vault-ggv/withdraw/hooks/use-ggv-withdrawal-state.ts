import { useMemo } from 'react';

import { useGGVBulkWithdrawalState } from './use-ggv-bulk-withdrawal-state';
import { useGGVUserShareState } from './use-ggv-shares-state';
import { useIsUnlocked } from './use-is-unlocked';

import type { GGVWithdrawalState } from '../types';

// Why the contracts stop a withdrawal now, if they do
export const useGGVWithdrawalState = (): GGVWithdrawalState => {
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

  return useMemo<GGVWithdrawalState>(() => {
    if (isWithdrawalLoading || isShareLoading) {
      return { isLoading: true, reason: null, canWithdraw: true };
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
          ? new Date(Number(shareData.shareUnlockTime) * 1000)
          : undefined,
      };
    }

    return { isLoading: false, reason: null, canWithdraw: true };
  }, [
    isWithdrawalLoading,
    isShareLoading,
    isWithdrawalError,
    withdrawalData,
    shareData,
    areSharesTimeLocked,
  ]);
};
