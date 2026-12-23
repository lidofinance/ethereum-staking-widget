import { MATOMO_LEND_EVENTS_TYPES } from 'consts/matomo';

/** the start and the confirmed end of a collateral supply */
export const LEND_SUPPLY_COLLATERAL_EVENTS = {
  start: MATOMO_LEND_EVENTS_TYPES.lendEthSupplyCollateralStart,
  finish: MATOMO_LEND_EVENTS_TYPES.lendEthSupplyCollateralFinish,
} as const;
