import type { Address } from 'viem';
import type { OnTradeParamsPayload } from '@cowprotocol/events';

import { shouldRefreshForSellToken } from './should-refresh-for-sell-token';

/**
 * - `accept`: a pair the widget may trade on its chain
 * - `refresh`: back to the last accepted pair on the widget's chain
 * - `follow`: the app moves to the widget's network, with a connected wallet
 *   only if the wallet switches too
 */
export type TradeParamsAction = 'accept' | 'refresh' | 'follow';

type ResolveTradeParamsChangeArgs = {
  widgetChainId: number;
  // networks the app offers to switch to
  switchableChainIds: readonly number[];
  // with a provider the widget stays on its chain; a wallet switch remounts it
  hasProvider: boolean;
  // the widget chain's sell allow-list
  sellTokens: ReadonlySet<Address>;
};

// the network first: the allow-list belongs to the widget's chain
export const resolveTradeParamsChange = (
  payload: OnTradeParamsPayload,
  {
    widgetChainId,
    switchableChainIds,
    hasProvider,
    sellTokens,
  }: ResolveTradeParamsChangeArgs,
): TradeParamsAction => {
  const { chainId, sellToken, buyToken } = payload;
  if (chainId && chainId !== widgetChainId) {
    return !hasProvider && switchableChainIds.includes(chainId)
      ? 'follow'
      : 'refresh';
  }
  // no bridging
  if (sellToken && buyToken && sellToken.chainId !== buyToken.chainId) {
    return 'refresh';
  }
  if (shouldRefreshForSellToken(payload, sellTokens)) return 'refresh';
  return 'accept';
};
