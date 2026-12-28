import { useEffect } from 'react';
import { useConnectionEffect } from 'wagmi';

import { canReconnect } from 'modules/web3';

import { clearSnapshots } from '../utils/browser-snapshot';

/**
 * Drops the saved portfolio answers with the wallet, on whatever page it
 * disconnects. A reconnect that is slow or fails is not a disconnect.
 */
export const useClearSnapshots = () => {
  useConnectionEffect({ onDisconnect: () => clearSnapshots() });

  useEffect(() => {
    // no wallet will come back: nobody to show them to
    if (!canReconnect()) clearSnapshots();
  }, []);
};
