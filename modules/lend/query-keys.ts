import { defineQueryKeys, keyByChain, keyByWallet } from 'modules/query';

import type { Address, Hex } from 'viem';

type MarketArgs = { marketId: Hex };

type VaultArgs = { vault: Address };

// a market ID is unique across the deployments of a chain
export const lendKeys = defineQueryKeys('lend', {
  market: keyByChain<MarketArgs>(),
  position: keyByWallet<MarketArgs>(),
  rateModel: keyByChain<MarketArgs>(),
  vaultSymbol: keyByChain<VaultArgs>(),
});
