import { defineQueryKeys, keyByChain, keyByWallet } from 'modules/query';

import type { Hex } from 'viem';

type MarketArgs = { marketId: Hex };

// a market ID is unique across the deployments of a chain
export const lendKeys = defineQueryKeys('lend', {
  market: keyByChain<MarketArgs>(),
  position: keyByWallet<MarketArgs>(),
});
