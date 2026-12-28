import { MATOMO_LEND_EVENTS_TYPES } from 'consts/matomo';

/** the start and the confirmed end of a repay */
export const LEND_REPAY_EVENTS = {
  start: MATOMO_LEND_EVENTS_TYPES.lendEthRepayStart,
  finish: MATOMO_LEND_EVENTS_TYPES.lendEthRepayFinish,
} as const;

/** the same for a repay with a collateral withdrawal in one transaction */
export const LEND_REPAY_WITHDRAW_EVENTS = {
  start: MATOMO_LEND_EVENTS_TYPES.lendEthRepayWithdrawStart,
  finish: MATOMO_LEND_EVENTS_TYPES.lendEthRepayWithdrawFinish,
} as const;
