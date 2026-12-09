import { MatomoEventType } from '@lidofinance/analytics-matomo';

export const enum MATOMO_TX_EVENTS_TYPES {
  // Stake (chain and token go as custom dimensions)
  stakingStart = 'stakingStart',
  stakingFinish = 'stakingFinish',

  // Wrap
  wrapApprovalStart = 'wrapApprovalStart',
  wrapApprovalFinish = 'wrapApprovalFinish',
  wrapStart = 'wrapStart',
  wrapFinish = 'wrapFinish',
  unwrapStart = 'unwrapStart',
  unwrapFinish = 'unwrapFinish',

  // Withdrawal
  withdrawalRequestApprovalStart = 'withdrawalRequestApprovalStart',
  withdrawalRequestApprovalFinish = 'withdrawalRequestApprovalFinish',
  withdrawalRequestStart = 'withdrawalRequestStart',
  withdrawalRequestFinish = 'withdrawalRequestFinish',
  withdrawalClaimStart = 'withdrawalClaimStart',
  withdrawalClaimFinish = 'withdrawalClaimFinish',

  // Dex withdrawal
  withdrawalDexSwapStart = 'withdrawalDexSwapStart',
  withdrawalDexSwapPosted = 'withdrawalDexSwapPosted',
  withdrawalDexSwapFinish = 'withdrawalDexSwapFinish',
  withdrawalDexSwapCancel = 'withdrawalDexSwapCancel',
  withdrawalDexQuoteViewed = 'withdrawalDexQuoteViewed',
  withdrawalDexQuoteError = 'withdrawalDexQuoteError',
  withdrawalDexSignedOrderMismatch = 'withdrawalDexSignedOrderMismatch',
  withdrawalDexSignedOrderMismatchProceed = 'withdrawalDexSignedOrderMismatchProceed',
  withdrawalDexSignedOrderUnverified = 'withdrawalDexSignedOrderUnverified',
  withdrawalDexSignedOrderUnverifiedRetry = 'withdrawalDexSignedOrderUnverifiedRetry',
  swapStart = 'swapStart',
  swapPosted = 'swapPosted',
  swapFinish = 'swapFinish',
  swapCancel = 'swapCancel',
  swapQuoteViewed = 'swapQuoteViewed',
  swapQuoteError = 'swapQuoteError',
  swapSignedOrderMismatch = 'swapSignedOrderMismatch',
  swapSignedOrderMismatchProceed = 'swapSignedOrderMismatchProceed',
  swapSignedOrderUnverified = 'swapSignedOrderUnverified',
  swapSignedOrderUnverifiedRetry = 'swapSignedOrderUnverifiedRetry',
}

export const MATOMO_TX_EVENTS: Record<MATOMO_TX_EVENTS_TYPES, MatomoEventType> =
  {
    // Staking, on any chain and with any token
    [MATOMO_TX_EVENTS_TYPES.stakingStart]: [
      'Ethereum_Staking_Widget',
      'Initiating staking transaction',
      'eth_widget_staking_start',
    ],
    [MATOMO_TX_EVENTS_TYPES.stakingFinish]: [
      'Ethereum_Staking_Widget',
      'Successful finish staking transaction',
      'eth_widget_staking_finish',
    ],

    [MATOMO_TX_EVENTS_TYPES.wrapApprovalStart]: [
      'Ethereum_Staking_Widget',
      'Start wrap approval',
      'eth_widget_wrap_approval_start',
    ],
    [MATOMO_TX_EVENTS_TYPES.wrapApprovalFinish]: [
      'Ethereum_Staking_Widget',
      'Finish wrap approval',
      'eth_widget_wrap_approval_finish',
    ],

    [MATOMO_TX_EVENTS_TYPES.wrapStart]: [
      'Ethereum_Staking_Widget',
      'Start wrap',
      'eth_widget_wrap_start',
    ],
    [MATOMO_TX_EVENTS_TYPES.wrapFinish]: [
      'Ethereum_Staking_Widget',
      'Finish wrap',
      'eth_widget_wrap_finish',
    ],

    [MATOMO_TX_EVENTS_TYPES.unwrapStart]: [
      'Ethereum_Staking_Widget',
      'Start unwrap',
      'eth_widget_unwrap_start',
    ],
    [MATOMO_TX_EVENTS_TYPES.unwrapFinish]: [
      'Ethereum_Staking_Widget',
      'Finish unwrap',
      'eth_widget_unwrap_finish',
    ],

    [MATOMO_TX_EVENTS_TYPES.withdrawalRequestApprovalStart]: [
      'Ethereum_Withdrawals_Widget',
      'Start withdrawal request approval',
      'eth_widget_withdrawal_request_approval_start',
    ],
    [MATOMO_TX_EVENTS_TYPES.withdrawalRequestApprovalFinish]: [
      'Ethereum_Withdrawals_Widget',
      'Finish withdrawal request approval',
      'eth_widget_withdrawal_request_approval_finish',
    ],
    [MATOMO_TX_EVENTS_TYPES.withdrawalRequestStart]: [
      'Ethereum_Withdrawals_Widget',
      'Start withdrawal request',
      'eth_widget_withdrawal_request_start',
    ],
    [MATOMO_TX_EVENTS_TYPES.withdrawalRequestFinish]: [
      'Ethereum_Withdrawals_Widget',
      'Finish withdrawal request',
      'eth_widget_withdrawal_request_finish',
    ],

    [MATOMO_TX_EVENTS_TYPES.withdrawalClaimStart]: [
      'Ethereum_Withdrawals_Widget',
      'Start withdrawal claim request',
      'eth_widget_withdrawal_claim_start',
    ],
    [MATOMO_TX_EVENTS_TYPES.withdrawalClaimFinish]: [
      'Ethereum_Withdrawals_Widget',
      'Finish withdrawal claim request',
      'eth_widget_withdrawal_claim_finish',
    ],

    // dex withdrawal events
    [MATOMO_TX_EVENTS_TYPES.withdrawalDexSwapStart]: [
      'Ethereum_Withdrawals_Widget',
      'Start swap',
      'eth_widget_withdrawal_start_swap',
    ],
    [MATOMO_TX_EVENTS_TYPES.withdrawalDexSwapPosted]: [
      'Ethereum_Withdrawals_Widget',
      'Swap order signed and posted',
      'eth_widget_withdrawal_swap_order_signed_and_posted',
    ],
    [MATOMO_TX_EVENTS_TYPES.withdrawalDexSwapFinish]: [
      'Ethereum_Withdrawals_Widget',
      'Swap order succesfully finished',
      'eth_widget_withdrawal_swap_order_sucessfully_finished',
    ],
    [MATOMO_TX_EVENTS_TYPES.withdrawalDexSwapCancel]: [
      'Ethereum_Withdrawals_Widget',
      'Swap order rejected',
      'eth_widget_withdrawal_swap_rejected',
    ],
    [MATOMO_TX_EVENTS_TYPES.withdrawalDexQuoteViewed]: [
      'Ethereum_Withdrawals_Widget',
      'Dex quote viewed',
      'eth_widget_withdrawal_dex_quote_viewed',
    ],
    [MATOMO_TX_EVENTS_TYPES.withdrawalDexQuoteError]: [
      'Ethereum_Withdrawals_Widget',
      'Dex quote error',
      'eth_widget_withdrawal_dex_quote_error',
    ],
    [MATOMO_TX_EVENTS_TYPES.withdrawalDexSignedOrderMismatch]: [
      'Ethereum_Withdrawals_Widget',
      "Signed order doesn't match the one Lido created",
      'eth_widget_withdrawal_swap_signed_order_mismatch',
    ],
    [MATOMO_TX_EVENTS_TYPES.withdrawalDexSignedOrderMismatchProceed]: [
      'Ethereum_Withdrawals_Widget',
      "Signed order doesn't match the one Lido created -> User confirmed to proceed",
      'eth_widget_withdrawal_swap_signed_order_mismatch_user_proceeds',
    ],
    [MATOMO_TX_EVENTS_TYPES.withdrawalDexSignedOrderUnverified]: [
      'Ethereum_Withdrawals_Widget',
      'Signed order validation error',
      'eth_widget_withdrawal_swap_signed_order_validation_error',
    ],
    [MATOMO_TX_EVENTS_TYPES.withdrawalDexSignedOrderUnverifiedRetry]: [
      'Ethereum_Withdrawals_Widget',
      'Signed order validation error -> Try again',
      'eth_widget_withdrawal_swap_signed_order_validation_error_try_again',
    ],
    [MATOMO_TX_EVENTS_TYPES.swapStart]: [
      'Ethereum_Swap_Widget',
      'Start swap',
      'eth_swap_start_swap',
    ],
    [MATOMO_TX_EVENTS_TYPES.swapPosted]: [
      'Ethereum_Swap_Widget',
      'Swap order signed and posted',
      'eth_swap_swap_order_signed_and_posted',
    ],
    [MATOMO_TX_EVENTS_TYPES.swapFinish]: [
      'Ethereum_Swap_Widget',
      'Swap order successfully finished',
      'eth_swap_swap_order_successfully_finished',
    ],
    [MATOMO_TX_EVENTS_TYPES.swapCancel]: [
      'Ethereum_Swap_Widget',
      'Swap order rejected',
      'eth_swap_swap_rejected',
    ],
    [MATOMO_TX_EVENTS_TYPES.swapQuoteViewed]: [
      'Ethereum_Swap_Widget',
      'Dex quote viewed',
      'eth_swap_dex_quote_viewed',
    ],
    [MATOMO_TX_EVENTS_TYPES.swapQuoteError]: [
      'Ethereum_Swap_Widget',
      'Dex quote error',
      'eth_swap_dex_quote_error',
    ],
    [MATOMO_TX_EVENTS_TYPES.swapSignedOrderMismatch]: [
      'Ethereum_Swap_Widget',
      "Signed order doesn't match the one Lido created",
      'eth_swap_signed_order_mismatch',
    ],
    [MATOMO_TX_EVENTS_TYPES.swapSignedOrderMismatchProceed]: [
      'Ethereum_Swap_Widget',
      "Signed order doesn't match the one Lido created -> User confirmed to proceed",
      'eth_swap_signed_order_mismatch_user_proceeds',
    ],
    [MATOMO_TX_EVENTS_TYPES.swapSignedOrderUnverified]: [
      'Ethereum_Swap_Widget',
      'Signed order validation error',
      'eth_swap_signed_order_validation_error',
    ],
    [MATOMO_TX_EVENTS_TYPES.swapSignedOrderUnverifiedRetry]: [
      'Ethereum_Swap_Widget',
      'Signed order validation error -> Try again',
      'eth_swap_signed_order_validation_error_try_again',
    ],
  };
