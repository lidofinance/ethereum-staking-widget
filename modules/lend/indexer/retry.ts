import { ZodError } from 'zod';

import { FetcherError } from 'utils/fetcherError';

const RATE_LIMIT_STATUS = 429;
const MAX_RETRIES = 2;

/** a React Query `retry`: a refused request or a bad response is not asked again */
export const shouldRetryLendIndexerRead = (
  failureCount: number,
  error: unknown,
) => {
  if (error instanceof ZodError) return false;
  if (error instanceof FetcherError) {
    // one more attempt when the indexer limits the rate
    if (error.status === RATE_LIMIT_STATUS) return failureCount < 1;
    if (error.status >= 400 && error.status < 500) return false;
  }
  return failureCount < MAX_RETRIES;
};
