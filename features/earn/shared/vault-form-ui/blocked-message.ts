// Texts for VaultFormSubmit `blockedMessage`. They replace the old warnings.

const DEPOSIT_PAUSED_TEXT =
  'Deposits are currently paused. Please try again later.';
const DEPOSIT_DEPRECATED_TEXT =
  'This vault is no longer accepting new deposits.';
const WITHDRAW_PAUSED_TEXT =
  'Withdrawals are currently paused. Please try again later.';

type DepositBlockedArgs = {
  isVaultAvailable: boolean;
  isDepositEnabled: boolean;
  isVaultDeprecated?: boolean;
  depositPauseReasonText?: string;
};

export const getDepositBlockedMessage = ({
  isVaultAvailable,
  isDepositEnabled,
  isVaultDeprecated,
  depositPauseReasonText,
}: DepositBlockedArgs): string | undefined => {
  // an unavailable vault asks to switch the chain instead
  if (!isVaultAvailable || isDepositEnabled) return undefined;
  if (depositPauseReasonText) return depositPauseReasonText;
  return isVaultDeprecated ? DEPOSIT_DEPRECATED_TEXT : DEPOSIT_PAUSED_TEXT;
};

type WithdrawBlockedArgs = {
  isVaultAvailable: boolean;
  isWithdrawEnabled: boolean;
  withdrawPauseReasonText?: string;
};

export const getWithdrawBlockedMessage = ({
  isVaultAvailable,
  isWithdrawEnabled,
  withdrawPauseReasonText,
}: WithdrawBlockedArgs): string | undefined => {
  if (!isVaultAvailable || isWithdrawEnabled) return undefined;
  return withdrawPauseReasonText || WITHDRAW_PAUSED_TEXT;
};
