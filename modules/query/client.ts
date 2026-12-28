import { QueryClient } from '@tanstack/react-query';
import { hashFn } from 'wagmi/query';

import { STRATEGY_LAZY } from './strategies';

/** the app's client: `QueryProvider` creates the one instance */
export const createQueryClient = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // React Query's hash with bigints: keys carry amounts
        queryKeyHashFn: hashFn,
        ...STRATEGY_LAZY,
      },
    },
  });

  // polling a working wallet client only swaps the object and recreates the SDK and the CoW widget; a failed one is still retried
  queryClient.setQueryDefaults(['walletClient'], {
    refetchInterval: (query) =>
      query.state.status === 'error' ? STRATEGY_LAZY.refetchInterval : false,
  });

  return queryClient;
};
