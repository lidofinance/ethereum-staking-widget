import type { LidoSDKWithdraw } from '@lidofinance/lido-ethereum-sdk/withdraw';
import { WQ_API_URLS } from '@lidofinance/lido-ethereum-sdk/common';
import invariant from 'tiny-invariant';

import { config } from 'config';

// TODO: import WqApiCustomUrlGetter from lido-ethereum-sdk once it exports it
type WqApiCustomUrlGetter = Parameters<
  LidoSDKWithdraw['waitingTime']['getWithdrawalWaitingTimeByAmount']
>[0]['getCustomApiUrl'];

/** a chain's WQ API: the app's own on the default chain, the SDK's known
 * one elsewhere (testnets), none otherwise */
export const getWqApiUrl = (chainId: number): string | undefined =>
  chainId === config.defaultChain
    ? config.wqAPIBasePath
    : WQ_API_URLS[chainId as keyof typeof WQ_API_URLS];

/** getWqApiUrl for the SDK's waiting time reads */
export const getWQApiUrlByChain: WqApiCustomUrlGetter = (
  defaultUrl,
  chainId,
) => {
  const url = getWqApiUrl(chainId) ?? defaultUrl;
  invariant(url, 'Missing URL for WQ API');
  return url;
};
