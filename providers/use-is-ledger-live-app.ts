import { useSearchParams } from 'react-router';

import { useAppFlag } from './app-flag';

// Config mounts before Wagmi. The URL covers first render and the flag survives navigation.
export const useIsLedgerLiveApp = () => {
  const [searchParams] = useSearchParams();
  return (
    useAppFlag() === 'ledger-live' || searchParams.get('app') === 'ledger-live'
  );
};
