import {
  MATOMO_CLICK_EVENTS_TYPES,
  type MATOMO_EVENT_TYPE,
} from 'consts/matomo';

/** how the user withdraws: the Lido queue, or a swap on a DEX */
export const WITHDRAWAL_MODES = ['lido', 'dex'] as const;

export type WithdrawalMode = (typeof WITHDRAWAL_MODES)[number];

/** tracked when the user picks a mode (not when it follows the chain) */
export const WITHDRAWAL_MODE_PICK_EVENTS: Record<
  WithdrawalMode,
  MATOMO_EVENT_TYPE
> = {
  lido: MATOMO_CLICK_EVENTS_TYPES.withdrawalUseLido,
  dex: MATOMO_CLICK_EVENTS_TYPES.withdrawalUseAggregators,
};
