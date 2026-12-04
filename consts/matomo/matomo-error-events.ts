import { MATOMO_CATEGORY } from './matomo-categories';
import { defineMatomoEvents, toMatomoEventKeys } from './matomo-event-keys';

export const MATOMO_ERROR_EVENTS = defineMatomoEvents({
  NOT_ENOUGH_ETHER: [
    MATOMO_CATEGORY.stakingErrors,
    'Not enough ether for gas.',
    'eth_widget_errors_not_enough_ether',
  ],
  DENIED_SIG: [
    MATOMO_CATEGORY.stakingErrors,
    'User denied the transaction signature.',
    'eth_widget_errors_user_denied_sig',
  ],
  DENIED_SIG_LEDGER_LIVE: [
    MATOMO_CATEGORY.stakingErrors,
    'Signature request was declined in Ledger Live (cancel or blind signing disabled).',
    'eth_widget_errors_denied_sig_ledger_live',
  ],
  TRANSACTION_REVERTED: [
    MATOMO_CATEGORY.stakingErrors,
    'Transaction was included into block but reverted during execution',
    'eth_widget_errors_transaction_reverted',
  ],
  ENABLE_BLIND_SIGNING: [
    MATOMO_CATEGORY.stakingErrors,
    'Please enable blind signing on your Ledger hardware wallet.',
    'eth_widget_errors_enable_blind_signing',
  ],
  LIMIT_REACHED: [
    MATOMO_CATEGORY.stakingErrors,
    'Transaction could not be completed because stake limit is exhausted. Please wait until the stake limit restores and try again. Otherwise, you can swap your Ethereum on 1inch platform instantly.',
    'eth_widget_errors_limit_reached',
  ],
  DEVICE_LOCKED: [
    MATOMO_CATEGORY.stakingErrors,
    'Please unlock your Ledger hardware wallet',
    'eth_widget_errors_device_locked',
  ],
  INVALID_REFERRAL: [
    MATOMO_CATEGORY.stakingErrors,
    'Invalid referral address or ENS',
    'eth_widget_errors_invalid_referral',
  ],
  INVALID_SIGNATURE: [
    MATOMO_CATEGORY.stakingErrors,
    'Invalid Permit signature. Perhaps it has expired or already been used. Try submitting a withdrawal request again.',
    'eth_widget_errors_invalid_signature',
  ],
  BUNDLE_NOT_FOUND: [
    MATOMO_CATEGORY.stakingErrors,
    'Could not locate transaction. Check your wallet for details.',
    'eth_widget_errors_bundle_not_found',
  ],
  UNAUTHORIZED_PROVIDER: [
    MATOMO_CATEGORY.stakingErrors,
    'Your wallet has not authorized this request.',
    'eth_widget_errors_unauthorized_provider',
  ],
  SITE_BLOCKED: [
    MATOMO_CATEGORY.stakingErrors,
    'Your wallet has temporarily blocked requests from this site.',
    'eth_widget_errors_site_blocked',
  ],
  PROVIDER_DISCONNECTED: [
    MATOMO_CATEGORY.stakingErrors,
    'Your wallet is disconnected.',
    'eth_widget_errors_provider_disconnected',
  ],
  CHAIN_DISCONNECTED: [
    MATOMO_CATEGORY.stakingErrors,
    'Your wallet is not connected to the selected network.',
    'eth_widget_errors_chain_disconnected',
  ],
  TX_SETTLED_DATA_UNAVAILABLE: [
    MATOMO_CATEGORY.stakingErrors,
    'Transaction settled but follow-up data could not be loaded',
    'eth_widget_errors_tx_settled_data_unavailable',
  ],
  QUOTE_CHANGED: [
    MATOMO_CATEGORY.stakingErrors,
    'The exchange rate has changed. Check the updated amount and try again.',
    'eth_widget_errors_quote_changed',
  ],
  UPGRADE_UNAVAILABLE: [
    MATOMO_CATEGORY.stakingErrors,
    'Upgrade stopped: the sync deposit queue charges a penalty',
    'eth_widget_errors_upgrade_unavailable',
  ],
  STAKE_WETH_INTERRUPTED: [
    MATOMO_CATEGORY.stakingErrors,
    'WETH unwrapped but the stake was not sent',
    'eth_widget_errors_stake_weth_interrupted',
  ],
  STAKE_WETH_L2_INTERRUPTED: [
    MATOMO_CATEGORY.stakingErrors,
    'WETH approved but the L2 stake was not sent',
    'eth_widget_errors_stake_weth_l2_interrupted',
  ],
  WRAP_WETH_INTERRUPTED: [
    MATOMO_CATEGORY.stakingErrors,
    'WETH unwrapped but the wrap was not sent',
    'eth_widget_errors_wrap_weth_interrupted',
  ],
  WRAP_INTERRUPTED: [
    MATOMO_CATEGORY.stakingErrors,
    'stETH approved but the wrap was not sent',
    'eth_widget_errors_wrap_interrupted',
  ],
  UNWRAP_INTERRUPTED: [
    MATOMO_CATEGORY.stakingErrors,
    'wstETH approved but the unwrap was not sent',
    'eth_widget_errors_unwrap_interrupted',
  ],
  DEPOSIT_INTERRUPTED: [
    MATOMO_CATEGORY.stakingErrors,
    'Tokens approved but the vault deposit was not sent',
    'eth_widget_errors_deposit_interrupted',
  ],
  DEPOSIT_RESET_INTERRUPTED: [
    MATOMO_CATEGORY.stakingErrors,
    'Token approval reset but the vault deposit was not sent',
    'eth_widget_errors_deposit_reset_interrupted',
  ],
  DEPOSIT_WRAPPED_INTERRUPTED: [
    MATOMO_CATEGORY.stakingErrors,
    'stETH wrapped but the vault deposit was not sent',
    'eth_widget_errors_deposit_wrapped_interrupted',
  ],
  WITHDRAWAL_REQUEST_INTERRUPTED: [
    MATOMO_CATEGORY.stakingErrors,
    'Tokens approved but the withdrawal request was not sent',
    'eth_widget_errors_withdrawal_request_interrupted',
  ],
  SOMETHING_WRONG: [
    MATOMO_CATEGORY.stakingErrors,
    'Something went wrong.',
    'eth_widget_errors_smth_wrong',
  ],
});

/** typed keys of `MATOMO_ERROR_EVENTS` */
export const MATOMO_ERROR_EVENTS_TYPES = toMatomoEventKeys(MATOMO_ERROR_EVENTS);
export type MATOMO_ERROR_EVENTS_TYPES = keyof typeof MATOMO_ERROR_EVENTS;
