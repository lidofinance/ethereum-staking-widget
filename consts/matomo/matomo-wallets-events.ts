import type { MatomoEventType } from '@lidofinance/analytics-matomo';
import type { WalletIdsEthereum } from 'reef-knot';

import { MATOMO_CATEGORY } from './matomo-categories';
import { defineMatomoEvents, toMatomoEventKeys } from './matomo-event-keys';

export const MATOMO_WALLET_EVENTS = defineMatomoEvents({
  walletConnected: [
    MATOMO_CATEGORY.staking,
    'Wallet is connected',
    'eth_widget_wallet_connected',
  ],
  walletAutoConnected: [
    MATOMO_CATEGORY.staking,
    'Wallet is auto-connected',
    'eth_widget_wallet_autoconnected',
  ],
  walletReconnected: [
    MATOMO_CATEGORY.staking,
    'Wallet is reconnected',
    'eth_widget_wallet_reconnected',
  ],
});

/** typed keys of `MATOMO_WALLET_EVENTS` */
export const MATOMO_WALLET_EVENTS_TYPES =
  toMatomoEventKeys(MATOMO_WALLET_EVENTS);
export type MATOMO_WALLET_EVENTS_TYPES = keyof typeof MATOMO_WALLET_EVENTS;

// per wallet: [label, slug]
type WalletEventsData = Partial<Record<WalletIdsEthereum, [string, string]>>;

const CONNECT_START: WalletEventsData = {
  ambire: ['on Ambire', 'ambire'],
  bitget: ['BitGet', 'bitget'],
  browserExtension: ['Browser', 'browser'],
  coinbaseSmartWallet: ['Coinbase Smart Wallet', 'coinbase_smart_wallet'],
  imToken: ['imToken', 'imtoken'],
  ledgerHID: ['Ledger', 'ledger'],
  metaMask: ['Metamask', 'metamask'],
  okx: ['OKX', 'okx'],
  walletConnect: ['WalletConnect', 'walletconnect'],
  anchorageDigital: ['Anchorage Digital', 'anchorage_digital'],
};

const CONNECT_SUCCESS: WalletEventsData = {
  ...CONNECT_START,
  ambire: ['Ambire', 'ambire'],
};

/** a wallet picked in the list; none for a wallet without an event */
export const walletConnectStartEvent = (
  walletId: WalletIdsEthereum,
): MatomoEventType | undefined => {
  const data = CONNECT_START[walletId];
  return (
    data && [
      MATOMO_CATEGORY.stakingConnectWallet,
      `Click ${data[0]} wallet`,
      `eth_widget_click_${data[1]}`,
    ]
  );
};

/** a wallet connected; none for a wallet without an event */
export const walletConnectSuccessEvent = (
  walletId: WalletIdsEthereum,
): MatomoEventType | undefined => {
  const data = CONNECT_SUCCESS[walletId];
  return (
    data && [
      MATOMO_CATEGORY.staking,
      `Connect ${data[0]}`,
      `eth_widget_connect_${data[1]}`,
    ]
  );
};
