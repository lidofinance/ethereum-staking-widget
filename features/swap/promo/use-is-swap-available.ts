import { useConfig } from 'config';
import { SWAP_PATH } from 'consts/urls';
import { useIsLedgerLive } from 'modules/web3';

// false when the swap page is off: manifest, URL params, Ledger Live or the IPFS build
export const useIsSwapAvailable = (): boolean => {
  const { pages } = useConfig().externalConfig;
  const isLedgerLive = useIsLedgerLive();

  return !pages[SWAP_PATH]?.shouldDisable && !isLedgerLive;
};
