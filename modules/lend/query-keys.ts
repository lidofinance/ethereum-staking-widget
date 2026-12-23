import { defineQueryKeys, keyByChain, keyByWallet } from 'modules/query';

import type { Address, Hex } from 'viem';
import type { LendHistoryKind, LendHistoryRange } from './indexer';

type MarketArgs = { marketId: Hex };

type TransactionsPageArgs = {
  types: readonly string[];
  limit: number;
  offset: number;
};

type HistoryArgs = MarketArgs & {
  kind: LendHistoryKind;
  range: LendHistoryRange;
};

type VaultArgs = { vault: Address };

// a market ID is unique across the deployments of a chain
export const lendKeys = defineQueryKeys('lend', {
  market: keyByChain<MarketArgs>(),
  position: keyByWallet<MarketArgs>(),
  wallet: keyByWallet<MarketArgs>(),
  rateModel: keyByChain<MarketArgs>(),
  vaultSymbol: keyByChain<VaultArgs>(),
  // indexer reads
  history: keyByChain<HistoryArgs>(),
  transactions: keyByChain<MarketArgs & TransactionsPageArgs>(),
  accountTransactions: keyByWallet<MarketArgs & TransactionsPageArgs>(),
  rewards: keyByWallet<MarketArgs>(),
  indexerMarket: keyByChain<MarketArgs>(),
});
