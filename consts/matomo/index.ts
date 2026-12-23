export * from './matomo-categories';
export * from './matomo-click-events';
export * from './matomo-tx-events';
export * from './matomo-wallets-events';
export * from './matomo-input-events';
export * from './matomo-fetch-events';
export * from './matomo-earn-events';
export * from './matomo-lend-events';
export * from './matomo-error-events';
export * from './matomo-dimensions';

import { MATOMO_CLICK_EVENTS } from './matomo-click-events';
import { MATOMO_TX_EVENTS } from './matomo-tx-events';
import { MATOMO_INPUT_EVENTS } from './matomo-input-events';
import { MATOMO_FETCH_EVENTS } from './matomo-fetch-events';
import { MATOMO_EARN_EVENTS } from './matomo-earn-events';
import { MATOMO_LEND_EVENTS } from './matomo-lend-events';
import { MATOMO_ERROR_EVENTS } from './matomo-error-events';
import { MATOMO_WALLET_EVENTS } from './matomo-wallets-events';

// every event map; their keys must not repeat across maps
export const MATOMO_EVENT_MAPS = [
  MATOMO_CLICK_EVENTS,
  MATOMO_TX_EVENTS,
  MATOMO_INPUT_EVENTS,
  MATOMO_FETCH_EVENTS,
  MATOMO_EARN_EVENTS,
  MATOMO_LEND_EVENTS,
  MATOMO_ERROR_EVENTS,
  MATOMO_WALLET_EVENTS,
] as const;

export const MATOMO_EVENTS = {
  ...MATOMO_CLICK_EVENTS,
  ...MATOMO_TX_EVENTS,
  ...MATOMO_INPUT_EVENTS,
  ...MATOMO_FETCH_EVENTS,
  ...MATOMO_EARN_EVENTS,
  ...MATOMO_LEND_EVENTS,
  ...MATOMO_ERROR_EVENTS,
  ...MATOMO_WALLET_EVENTS,
};
export type MATOMO_EVENT_TYPE = keyof typeof MATOMO_EVENTS;
