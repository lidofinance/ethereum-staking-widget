import { useConnectorInfo } from 'reef-knot';
import { useIsLedgerLiveApp } from 'providers/use-is-ledger-live-app';

export const useIsLedgerLive = () => {
  const isLedgerLiveApp = useIsLedgerLiveApp();
  const { isLedgerLive } = useConnectorInfo();

  return isLedgerLiveApp || isLedgerLive;
};

export const useIsLedgerHardware = () => {
  const { isLedger } = useConnectorInfo();
  return isLedger;
};

export const useIsSafeWallet = () => {
  const { isGnosis } = useConnectorInfo();
  return isGnosis;
};
