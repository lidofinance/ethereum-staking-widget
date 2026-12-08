import { MATOMO_CATEGORY } from './matomo-categories';
import { defineMatomoEvents, toMatomoEventKeys } from './matomo-event-keys';

export const MATOMO_FETCH_EVENTS = defineMatomoEvents({
  ethRewardsDashboardDownloaded: [
    MATOMO_CATEGORY.rewards,
    'Rewards dashboard is downloaded',
    'eth_rewards_rewards_dashboard_downloaded',
  ],
});

/** typed keys of `MATOMO_FETCH_EVENTS` */
export const MATOMO_FETCH_EVENTS_TYPES = toMatomoEventKeys(MATOMO_FETCH_EVENTS);
export type MATOMO_FETCH_EVENTS_TYPES = keyof typeof MATOMO_FETCH_EVENTS;
