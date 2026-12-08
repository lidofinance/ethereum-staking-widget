import { FetcherError } from 'utils/fetcherError';

export type RewardsErrorReason =
  'rateLimited' | 'serviceDown' | 'tooManyTransfers' | 'other';

const REASONS_BY_STATUS: Partial<Record<number, RewardsErrorReason>> = {
  429: 'rateLimited',
  503: 'serviceDown',
  // the backend stops parsing an address's transfers past a limit
  422: 'tooManyTransfers',
};

export const getRewardsErrorReason = (error: unknown): RewardsErrorReason =>
  (error instanceof FetcherError && REASONS_BY_STATUS[error.status]) || 'other';
