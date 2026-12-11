import type {
  ReefKnotConfig,
  ReefKnotWalletsModalConfig,
  WalletIdsEthereum,
} from 'reef-knot';

import {
  MATOMO_CLICK_EVENTS_TYPES,
  MATOMO_WALLET_EVENTS_TYPES,
  walletConnectStartEvent,
  walletConnectSuccessEvent,
} from 'consts/matomo';
import { trackMatomoEvent } from 'utils/track-matomo-event';

type MetricProps = Pick<
  ReefKnotWalletsModalConfig<WalletIdsEthereum>,
  | 'onClickTermsAccept'
  | 'onClickWalletsMore'
  | 'onClickWalletsLess'
  | 'onConnectStart'
  | 'onConnectSuccess'
> &
  Pick<ReefKnotConfig, 'onAutoConnect' | 'onReconnect'>;

/** reef-knot's wallet callbacks, tracked */
export const walletMetricProps: MetricProps = {
  onClickWalletsLess: () =>
    trackMatomoEvent(MATOMO_CLICK_EVENTS_TYPES.clickShowLessWallets),
  onClickWalletsMore: () =>
    trackMatomoEvent(MATOMO_CLICK_EVENTS_TYPES.clickShowMoreWallets),
  onConnectStart: ({ walletId }) => {
    const event = walletConnectStartEvent(walletId);
    if (event) trackMatomoEvent(event);
  },
  onConnectSuccess: ({ walletId }) => {
    const event = walletConnectSuccessEvent(walletId);
    if (!event) return;
    trackMatomoEvent(event);
    trackMatomoEvent(MATOMO_WALLET_EVENTS_TYPES.walletConnected);
  },
  onAutoConnect: () =>
    trackMatomoEvent(MATOMO_WALLET_EVENTS_TYPES.walletAutoConnected),
  onReconnect: () =>
    trackMatomoEvent(MATOMO_WALLET_EVENTS_TYPES.walletReconnected),
};
