import { LOCALE } from 'config/groups/locale';

import { useGGVWithdrawalState } from './hooks/use-ggv-withdrawal-state';
import { useGGVAvailable } from '../hooks/use-ggv-available';

import type { GGVWithdrawStoppedReason } from './types';

const BLOCKED_TEXT: Record<NonNullable<GGVWithdrawStoppedReason>, string> = {
  paused: 'Withdrawals are currently paused. Please try again later.',
  'withdrawal-stopped':
    'Withdrawals are currently paused. Please try again later.',
  'withdrawal-zero-capacity':
    'The vault currently has no capacity for WETH withdrawals.',
  'transfer-from-shares-blocked': 'You are not allowed to transfer shares.',
  'transfer-from-shares-time-locked':
    'Recent deposits can’t be withdrawn the first 24 hours, please wait until',
  'bulk-withdraw-unavailable':
    'Instant withdrawals are not available yet. Please try again later.',
  'state-unavailable':
    'Could not load the withdrawal data. Please try again later.',
};

const formatUnlockTime = (unlockTime: Date) =>
  unlockTime.toLocaleString(LOCALE, {
    dateStyle: 'medium',
    timeStyle: 'short',
    hour12: false,
  });

// Why a withdrawal is not possible now, or undefined
export const useGGVWithdrawBlockedMessage = (): string | undefined => {
  const { isGGVAvailable, isWithdrawEnabled, withdrawPauseReasonText } =
    useGGVAvailable();
  const { reason: contractReason, unlockTime } = useGGVWithdrawalState();

  // an unavailable vault asks to switch the chain instead
  if (!isGGVAvailable) return undefined;

  // the custom pause reason from the config wins
  if (!isWithdrawEnabled && withdrawPauseReasonText) {
    return withdrawPauseReasonText;
  }

  const reason = isWithdrawEnabled ? contractReason : 'paused';
  if (reason === 'transfer-from-shares-time-locked' && unlockTime) {
    return `${BLOCKED_TEXT[reason]} ${formatUnlockTime(unlockTime)}.`;
  }
  if (reason) return BLOCKED_TEXT[reason];

  return undefined;
};
