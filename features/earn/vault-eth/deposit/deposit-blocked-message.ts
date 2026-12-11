import { TOKEN_SYMBOLS } from 'consts/tokens';
import { useEarnGeoGate } from 'features/earn/shared/hooks/use-earn-geo-gate';
import { getDepositBlockedMessage } from 'features/earn/shared/vault-form-ui';

import { useEthVaultAvailable } from '../hooks/use-vault-available';
import { useEthVaultDepositRequest } from './hooks/use-deposit-request';
import { asEthDepositToken } from '../utils';

import type { EthDepositTokenSymbolForm } from '../types';

// GeoNotice above the form explains the region lock, so the reason is short
const GEO_CHECKING_TEXT = 'Checking your region';
const GEO_LIMITED_TEXT = 'Not available in your region';

const getLockedText = (token: EthDepositTokenSymbolForm) => {
  const tokenName =
    token === TOKEN_SYMBOLS.steth
      ? 'stETH (which is wrapped into wstETH)'
      : token;
  return `You already have a pending request in ${tokenName}. To create a new deposit, please select a different token or cancel the existing deposit.`;
};

// Why a deposit in the token is not possible now, or undefined
export const useEthVaultDepositBlockedMessage = (
  token: EthDepositTokenSymbolForm,
): string | undefined => {
  const { isEthVaultAvailable, isDepositEnabled, depositPauseReasonText } =
    useEthVaultAvailable();
  const { isGeoChecking, isDepositGeoAvailable } = useEarnGeoGate();
  // stETH deposits go through the wstETH queue: a wstETH request locks stETH too
  const requestToken =
    token === TOKEN_SYMBOLS.steth ? TOKEN_SYMBOLS.wsteth : token;
  const depositRequest = useEthVaultDepositRequest({
    token: asEthDepositToken(requestToken),
  });

  const pausedText = getDepositBlockedMessage({
    isVaultAvailable: isEthVaultAvailable,
    isDepositEnabled,
    depositPauseReasonText,
  });
  if (pausedText) return pausedText;
  if (isGeoChecking) return GEO_CHECKING_TEXT;
  if (!isDepositGeoAvailable) return GEO_LIMITED_TEXT;
  // the last request in this token must be claimable before a new one
  if (depositRequest && !depositRequest.isClaimable)
    return getLockedText(token);
  return undefined;
};
