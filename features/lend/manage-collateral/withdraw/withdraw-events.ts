import { MATOMO_LEND_EVENTS_TYPES } from 'consts/matomo';

/** the start and the confirmed end of a collateral withdrawal */
export const LEND_WITHDRAW_COLLATERAL_EVENTS = {
  start: MATOMO_LEND_EVENTS_TYPES.lendEthWithdrawCollateralStart,
  finish: MATOMO_LEND_EVENTS_TYPES.lendEthWithdrawCollateralFinish,
} as const;
