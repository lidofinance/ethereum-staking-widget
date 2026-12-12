import { MATOMO_CATEGORY } from './matomo-categories';
import { defineMatomoEvents, toMatomoEventKeys } from './matomo-event-keys';

export const MATOMO_TX_EVENTS = defineMatomoEvents({
  // Staking, on any chain and with any token
  stakingStart: [
    MATOMO_CATEGORY.staking,
    'Initiating staking transaction',
    'eth_widget_staking_start',
  ],
  stakingFinish: [
    MATOMO_CATEGORY.staking,
    'Successful finish staking transaction',
    'eth_widget_staking_finish',
  ],

  wrapApprovalStart: [
    MATOMO_CATEGORY.staking,
    'Start wrap approval',
    'eth_widget_wrap_approval_start',
  ],
  wrapApprovalFinish: [
    MATOMO_CATEGORY.staking,
    'Finish wrap approval',
    'eth_widget_wrap_approval_finish',
  ],

  wrapStart: [MATOMO_CATEGORY.staking, 'Start wrap', 'eth_widget_wrap_start'],
  wrapFinish: [
    MATOMO_CATEGORY.staking,
    'Finish wrap',
    'eth_widget_wrap_finish',
  ],

  unwrapStart: [
    MATOMO_CATEGORY.staking,
    'Start unwrap',
    'eth_widget_unwrap_start',
  ],
  unwrapFinish: [
    MATOMO_CATEGORY.staking,
    'Finish unwrap',
    'eth_widget_unwrap_finish',
  ],

  withdrawalRequestApprovalStart: [
    MATOMO_CATEGORY.staking,
    'Start withdrawal request approval',
    'eth_widget_withdrawal_request_approval_start',
  ],
  withdrawalRequestApprovalFinish: [
    MATOMO_CATEGORY.staking,
    'Finish withdrawal request approval',
    'eth_widget_withdrawal_request_approval_finish',
  ],
  withdrawalRequestStart: [
    MATOMO_CATEGORY.staking,
    'Start withdrawal request',
    'eth_widget_withdrawal_request_start',
  ],
  withdrawalRequestFinish: [
    MATOMO_CATEGORY.staking,
    'Finish withdrawal request',
    'eth_widget_withdrawal_request_finish',
  ],

  withdrawalClaimStart: [
    MATOMO_CATEGORY.staking,
    'Start withdrawal claim request',
    'eth_widget_withdrawal_claim_start',
  ],
  withdrawalClaimFinish: [
    MATOMO_CATEGORY.staking,
    'Finish withdrawal claim request',
    'eth_widget_withdrawal_claim_finish',
  ],

  // dex withdrawal events
  withdrawalDexSwapStart: [
    MATOMO_CATEGORY.staking,
    'Start swap',
    'eth_widget_withdrawal_start_swap',
  ],
  withdrawalDexSwapPosted: [
    MATOMO_CATEGORY.staking,
    'Swap order signed and posted',
    'eth_widget_withdrawal_swap_order_signed_and_posted',
  ],
  withdrawalDexSwapFinish: [
    MATOMO_CATEGORY.staking,
    'Swap order succesfully finished',
    'eth_widget_withdrawal_swap_order_sucessfully_finished',
  ],
  withdrawalDexSwapCancel: [
    MATOMO_CATEGORY.staking,
    'Swap order rejected',
    'eth_widget_withdrawal_swap_rejected',
  ],
  withdrawalDexQuoteViewed: [
    MATOMO_CATEGORY.staking,
    'Dex quote viewed',
    'eth_widget_withdrawal_dex_quote_viewed',
  ],
  withdrawalDexQuoteError: [
    MATOMO_CATEGORY.staking,
    'Dex quote error',
    'eth_widget_withdrawal_dex_quote_error',
  ],
  swapStart: [MATOMO_CATEGORY.swap, 'Start swap', 'eth_swap_start_swap'],
  swapPosted: [
    MATOMO_CATEGORY.swap,
    'Swap order signed and posted',
    'eth_swap_swap_order_signed_and_posted',
  ],
  swapFinish: [
    MATOMO_CATEGORY.swap,
    'Swap order successfully finished',
    'eth_swap_swap_order_successfully_finished',
  ],
  swapCancel: [
    MATOMO_CATEGORY.swap,
    'Swap order rejected',
    'eth_swap_swap_rejected',
  ],
  swapQuoteViewed: [
    MATOMO_CATEGORY.swap,
    'Dex quote viewed',
    'eth_swap_dex_quote_viewed',
  ],
  swapQuoteError: [
    MATOMO_CATEGORY.swap,
    'Dex quote error',
    'eth_swap_dex_quote_error',
  ],
});

/** typed keys of `MATOMO_TX_EVENTS` */
export const MATOMO_TX_EVENTS_TYPES = toMatomoEventKeys(MATOMO_TX_EVENTS);
export type MATOMO_TX_EVENTS_TYPES = keyof typeof MATOMO_TX_EVENTS;
