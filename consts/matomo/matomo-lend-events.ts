import { MATOMO_CATEGORY } from './matomo-categories';
import { defineMatomoEvents, toMatomoEventKeys } from './matomo-event-keys';

// The category and the names match the reports the analytics team reads.
export const MATOMO_LEND_EVENTS = defineMatomoEvents({
  lendEthHeroLend: [
    MATOMO_CATEGORY.lendEthMarket,
    'Click ”Lend” in hero card',
    'eth_lend_lend',
  ],
  lendEthLendingStart: [
    MATOMO_CATEGORY.lendEthMarket,
    'Click on “Lend” button (Manage position popup)',
    'eth_lend_lending_start',
  ],
  lendEthLendingFinish: [
    MATOMO_CATEGORY.lendEthMarket,
    'Show “Deposit submitted” popup',
    'eth_lend_lending_finish',
  ],
});

/** typed keys of `MATOMO_LEND_EVENTS` */
export const MATOMO_LEND_EVENTS_TYPES = toMatomoEventKeys(MATOMO_LEND_EVENTS);
export type MATOMO_LEND_EVENTS_TYPES = keyof typeof MATOMO_LEND_EVENTS;
