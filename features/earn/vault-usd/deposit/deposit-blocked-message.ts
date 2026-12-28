import { getDepositBlockedMessage } from 'features/earn/shared/vault-form-ui';
import { useEarnGeoGate } from 'features/earn/shared/hooks/use-earn-geo-gate';

import { useUsdVaultAvailable } from '../hooks/use-vault-available';
import { asUsdDepositToken } from '../utils';
import { useUsdVaultDepositRequest } from './hooks/use-deposit-request';

import type { UsdDepositTokenSymbol } from '../types';

// Why a deposit in this token is not possible now, or undefined
export const useUsdVaultDepositBlockedMessage = (
  token: UsdDepositTokenSymbol,
): string | undefined => {
  const { isUsdVaultAvailable, isDepositEnabled, depositPauseReasonText } =
    useUsdVaultAvailable();
  const { isGeoChecking, isDepositGeoAvailable } = useEarnGeoGate();
  const depositRequest = useUsdVaultDepositRequest({
    token: asUsdDepositToken(token),
  });

  const pauseMessage = getDepositBlockedMessage({
    isVaultAvailable: isUsdVaultAvailable,
    isDepositEnabled,
    depositPauseReasonText,
  });
  if (pauseMessage) return pauseMessage;

  // The geo notice on the page tells the details.
  if (isGeoChecking) return 'Checking your region';
  if (!isDepositGeoAvailable) return 'Not available in your region';

  // The vault keeps one pending request per token.
  if (depositRequest && !depositRequest.isClaimable)
    return `You already have a pending request in ${token}. To create a new deposit, please select a different token or cancel the existing deposit.`;

  return undefined;
};
