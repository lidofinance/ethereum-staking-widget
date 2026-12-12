import { MATOMO_CATEGORY } from './matomo-categories';
import { defineMatomoEvents, toMatomoEventKeys } from './matomo-event-keys';

export const MATOMO_INPUT_EVENTS = defineMatomoEvents({
  ethRewardsEnterAddressManually: [
    MATOMO_CATEGORY.rewards,
    'Enter wallet address to the input manually',
    'eth_widget_enter_address_manually',
  ],
  ethRewardsEnterAddressAuto: [
    MATOMO_CATEGORY.rewards,
    'Auto-entering the wallet address',
    'eth_widget_enter_address_auto',
  ],

  stakingMoreLiquidity: [
    MATOMO_CATEGORY.staking,
    'Direct Staking user may want more liquidity',
    'eth_widget_staking_whale',
  ],
  walletChainChanged: [
    MATOMO_CATEGORY.staking,
    'Wallet chain changed',
    'eth_widget_wallet_chain_changed',
  ],
});

/** typed keys of `MATOMO_INPUT_EVENTS` */
export const MATOMO_INPUT_EVENTS_TYPES = toMatomoEventKeys(MATOMO_INPUT_EVENTS);
export type MATOMO_INPUT_EVENTS_TYPES = keyof typeof MATOMO_INPUT_EVENTS;
