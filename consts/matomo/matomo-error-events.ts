import { MatomoEventType } from '@lidofinance/analytics-matomo';

export const enum MATOMO_ERROR_EVENTS_TYPES {
  NOT_ENOUGH_ETHER = 'NOT_ENOUGH_ETHER',
  DENIED_SIG = 'DENIED_SIG',
  DENIED_SIG_LEDGER_LIVE = 'DENIED_SIG_LEDGER_LIVE',
  SIGNED_DATA_MISMATCH = 'SIGNED_DATA_MISMATCH',
  FEE_EXTENSION_DETECTED = 'FEE_EXTENSION_DETECTED',
  TRANSACTION_REVERTED = 'TRANSACTION_REVERTED',
  ENABLE_BLIND_SIGNING = 'ENABLE_BLIND_SIGNING',
  LIMIT_REACHED = 'LIMIT_REACHED',
  DEVICE_LOCKED = 'DEVICE_LOCKED',
  INVALID_REFERRAL = 'INVALID_REFERRAL',
  INVALID_SIGNATURE = 'INVALID_SIGNATURE',
  BUNDLE_NOT_FOUND = 'BUNDLE_NOT_FOUND',
  UNAUTHORIZED_PROVIDER = 'UNAUTHORIZED_PROVIDER',
  SITE_BLOCKED = 'SITE_BLOCKED',
  PROVIDER_DISCONNECTED = 'PROVIDER_DISCONNECTED',
  CHAIN_DISCONNECTED = 'CHAIN_DISCONNECTED',
  TX_SETTLED_DATA_UNAVAILABLE = 'TX_SETTLED_DATA_UNAVAILABLE',
  QUOTE_CHANGED = 'QUOTE_CHANGED',
  UPGRADE_UNAVAILABLE = 'UPGRADE_UNAVAILABLE',
  STAKE_WETH_INTERRUPTED = 'STAKE_WETH_INTERRUPTED',
  STAKE_WETH_L2_INTERRUPTED = 'STAKE_WETH_L2_INTERRUPTED',
  WRAP_INTERRUPTED = 'WRAP_INTERRUPTED',
  UNWRAP_INTERRUPTED = 'UNWRAP_INTERRUPTED',
  DEPOSIT_INTERRUPTED = 'DEPOSIT_INTERRUPTED',
  DEPOSIT_RESET_INTERRUPTED = 'DEPOSIT_RESET_INTERRUPTED',
  DEPOSIT_WRAPPED_INTERRUPTED = 'DEPOSIT_WRAPPED_INTERRUPTED',
  WITHDRAWAL_REQUEST_INTERRUPTED = 'WITHDRAWAL_REQUEST_INTERRUPTED',
  SOMETHING_WRONG = 'SOMETHING_WRONG',
}

export const MATOMO_ERROR_EVENTS: Record<
  MATOMO_ERROR_EVENTS_TYPES,
  MatomoEventType
> = {
  [MATOMO_ERROR_EVENTS_TYPES.NOT_ENOUGH_ETHER]: [
    'Ethereum_Staking_Widget_Errors',
    'Not enough ether for gas.',
    'eth_widget_errors_not_enough_ether',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.DENIED_SIG]: [
    'Ethereum_Staking_Widget_Errors',
    'User denied the transaction signature.',
    'eth_widget_errors_user_denied_sig',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.DENIED_SIG_LEDGER_LIVE]: [
    'Ethereum_Staking_Widget_Errors',
    'Signature request was declined in Ledger Live (cancel or blind signing disabled).',
    'eth_widget_errors_denied_sig_ledger_live',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.SIGNED_DATA_MISMATCH]: [
    'Ethereum_Staking_Widget_Errors',
    'Wallet signature does not match the verified CoW Swap order.',
    'eth_widget_errors_signed_data_mismatch',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.FEE_EXTENSION_DETECTED]: [
    'Ethereum_Staking_Widget_Errors',
    'Native ETH sale sent to the wallet with a CoW order-changing extension detected.',
    'eth_widget_errors_fee_extension_detected',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.TRANSACTION_REVERTED]: [
    'Ethereum_Staking_Widget_Errors',
    'Transaction was included into block but reverted during execution',
    'eth_widget_errors_transaction_reverted',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.ENABLE_BLIND_SIGNING]: [
    'Ethereum_Staking_Widget_Errors',
    'Please enable blind signing on your Ledger hardware wallet.',
    'eth_widget_errors_enable_blind_signing',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.LIMIT_REACHED]: [
    'Ethereum_Staking_Widget_Errors',
    'Transaction could not be completed because stake limit is exhausted. Please wait until the stake limit restores and try again. Otherwise, you can swap your Ethereum on 1inch platform instantly.',
    'eth_widget_errors_limit_reached',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.DEVICE_LOCKED]: [
    'Ethereum_Staking_Widget_Errors',
    'Please unlock your Ledger hardware wallet',
    'eth_widget_errors_device_locked',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.INVALID_REFERRAL]: [
    'Ethereum_Staking_Widget_Errors',
    'Invalid referral address or ENS',
    'eth_widget_errors_invalid_referral',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.INVALID_SIGNATURE]: [
    'Ethereum_Staking_Widget_Errors',
    'Invalid Permit signature. Perhaps it has expired or already been used. Try submitting a withdrawal request again.',
    'eth_widget_errors_invalid_signature',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.BUNDLE_NOT_FOUND]: [
    'Ethereum_Staking_Widget_Errors',
    'Could not locate transaction. Check your wallet for details.',
    'eth_widget_errors_bundle_not_found',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.UNAUTHORIZED_PROVIDER]: [
    'Ethereum_Staking_Widget_Errors',
    'Your wallet has not authorized this request.',
    'eth_widget_errors_unauthorized_provider',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.SITE_BLOCKED]: [
    'Ethereum_Staking_Widget_Errors',
    'Your wallet has temporarily blocked requests from this site.',
    'eth_widget_errors_site_blocked',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.PROVIDER_DISCONNECTED]: [
    'Ethereum_Staking_Widget_Errors',
    'Your wallet is disconnected.',
    'eth_widget_errors_provider_disconnected',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.CHAIN_DISCONNECTED]: [
    'Ethereum_Staking_Widget_Errors',
    'Your wallet is not connected to the selected network.',
    'eth_widget_errors_chain_disconnected',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.TX_SETTLED_DATA_UNAVAILABLE]: [
    'Ethereum_Staking_Widget_Errors',
    'Transaction settled but follow-up data could not be loaded',
    'eth_widget_errors_tx_settled_data_unavailable',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.QUOTE_CHANGED]: [
    'Ethereum_Staking_Widget_Errors',
    'The exchange rate has changed. Check the updated amount and try again.',
    'eth_widget_errors_quote_changed',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.UPGRADE_UNAVAILABLE]: [
    'Ethereum_Staking_Widget_Errors',
    'Upgrade stopped: the sync deposit queue charges a penalty',
    'eth_widget_errors_upgrade_unavailable',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.STAKE_WETH_INTERRUPTED]: [
    'Ethereum_Staking_Widget_Errors',
    'WETH unwrapped but the stake was not sent',
    'eth_widget_errors_stake_weth_interrupted',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.STAKE_WETH_L2_INTERRUPTED]: [
    'Ethereum_Staking_Widget_Errors',
    'WETH approved but the L2 stake was not sent',
    'eth_widget_errors_stake_weth_l2_interrupted',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.WRAP_INTERRUPTED]: [
    'Ethereum_Staking_Widget_Errors',
    'stETH approved but the wrap was not sent',
    'eth_widget_errors_wrap_interrupted',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.UNWRAP_INTERRUPTED]: [
    'Ethereum_Staking_Widget_Errors',
    'wstETH approved but the unwrap was not sent',
    'eth_widget_errors_unwrap_interrupted',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.DEPOSIT_INTERRUPTED]: [
    'Ethereum_Staking_Widget_Errors',
    'Tokens approved but the vault deposit was not sent',
    'eth_widget_errors_deposit_interrupted',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.DEPOSIT_RESET_INTERRUPTED]: [
    'Ethereum_Staking_Widget_Errors',
    'Token approval reset but the vault deposit was not sent',
    'eth_widget_errors_deposit_reset_interrupted',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.DEPOSIT_WRAPPED_INTERRUPTED]: [
    'Ethereum_Staking_Widget_Errors',
    'stETH wrapped but the vault deposit was not sent',
    'eth_widget_errors_deposit_wrapped_interrupted',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.WITHDRAWAL_REQUEST_INTERRUPTED]: [
    'Ethereum_Staking_Widget_Errors',
    'Tokens approved but the withdrawal request was not sent',
    'eth_widget_errors_withdrawal_request_interrupted',
  ],
  [MATOMO_ERROR_EVENTS_TYPES.SOMETHING_WRONG]: [
    'Ethereum_Staking_Widget_Errors',
    'Something went wrong.',
    'eth_widget_errors_smth_wrong',
  ],
};
