import { useIsLedgerLive } from 'modules/web3';

// requests one transaction may carry, to request or claim; Ledger clear
// signing takes 2
const MAX_REQUEST_COUNT = 256;
const MAX_REQUEST_COUNT_LEDGER_LIVE = 2;

export const useMaxRequestCount = () =>
  useIsLedgerLive() ? MAX_REQUEST_COUNT_LEDGER_LIVE : MAX_REQUEST_COUNT;
