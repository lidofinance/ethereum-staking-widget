import { useConnectorInfo } from 'reef-knot';
import { useAppFlag } from 'providers/app-flag';

export const useIsLedgerLive = () => {
  const appFlag = useAppFlag();
  const { isLedgerLive } = useConnectorInfo();

  return appFlag === 'ledger-live' || isLedgerLive;
};

export const useIsLedgerHardware = () => {
  const { isLedger } = useConnectorInfo();
  return isLedger;
};

export const useIsSafeWallet = () => {
  const { isGnosis } = useConnectorInfo();
  return isGnosis;
};
