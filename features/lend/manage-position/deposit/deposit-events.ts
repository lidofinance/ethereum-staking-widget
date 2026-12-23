import { MATOMO_LEND_EVENTS_TYPES } from 'consts/matomo';

/** the start and the confirmed end of a deposit */
export const LEND_DEPOSIT_EVENTS = {
  start: MATOMO_LEND_EVENTS_TYPES.lendEthLendingStart,
  finish: MATOMO_LEND_EVENTS_TYPES.lendEthLendingFinish,
} as const;
