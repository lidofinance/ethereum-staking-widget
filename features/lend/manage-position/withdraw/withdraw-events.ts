import { MATOMO_LEND_EVENTS_TYPES } from 'consts/matomo';

/** the start and the confirmed end of a withdrawal */
export const LEND_WITHDRAW_EVENTS = {
  start: MATOMO_LEND_EVENTS_TYPES.lendEthWithdrawalStart,
  finish: MATOMO_LEND_EVENTS_TYPES.lendEthWithdrawalFinish,
} as const;

/** the same for a withdrawal over the liquidity of the market */
export const LEND_FALLBACK_WITHDRAW_EVENTS = {
  start: MATOMO_LEND_EVENTS_TYPES.lendEthFallbackWithdrawalStart,
  finish: MATOMO_LEND_EVENTS_TYPES.lendEthFallbackWithdrawalFinish,
} as const;
