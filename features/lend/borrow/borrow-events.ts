import { MATOMO_LEND_EVENTS_TYPES } from 'consts/matomo';

/** the start and the confirmed end of a loan */
export const LEND_BORROW_EVENTS = {
  start: MATOMO_LEND_EVENTS_TYPES.lendEthBorrowStart,
  finish: MATOMO_LEND_EVENTS_TYPES.lendEthBorrowFinish,
} as const;
