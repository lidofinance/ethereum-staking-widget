import { useConfig } from 'config';
import { useIsLedgerLive } from 'modules/web3';

/** Ledger Live reaches L2s only with the remote `ledgerLiveL2` flag on */
export const useIsLedgerLiveL2Blocked = () => {
  const { featureFlags } = useConfig().externalConfig;
  const isLedgerLive = useIsLedgerLive();
  return isLedgerLive && !featureFlags?.ledgerLiveL2;
};
