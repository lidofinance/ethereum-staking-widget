import { useCallback } from 'react';
import { useConnectionFlow } from 'reef-knot';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { useUserConfig } from 'config/user-config';
import { trackMatomoEvent } from 'utils/track-matomo-event';

// the click of any "Connect wallet" button: tracked, and inert where not allowed
export const useConnectWallet = () => {
  const { isWalletConnectionAllowed } = useUserConfig();
  const { startConnection } = useConnectionFlow();

  const handleConnect = useCallback(() => {
    trackMatomoEvent(MATOMO_CLICK_EVENTS_TYPES.connectWallet);
    if (!isWalletConnectionAllowed) return;
    void startConnection();
  }, [isWalletConnectionAllowed, startConnection]);

  return { isWalletConnectionAllowed, handleConnect };
};
