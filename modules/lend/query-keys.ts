import { defineQueryKeys, keyByChain, keyByWallet } from 'modules/query';

import type { Address, Hash, Hex } from 'viem';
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

type RepayFormArgs = { hash: string; caller: Address };

type GuardianArgs = { guardianSignals: Address };

// a market ID is unique across the deployments of a chain
export const lendKeys = defineQueryKeys('lend', {
  market: keyByChain<MarketArgs>(),
  position: keyByWallet<MarketArgs>(),
  wallet: keyByWallet<MarketArgs>(),
  collateralWallet: keyByWallet<MarketArgs>(),
  fallbackExit: keyByWallet<MarketArgs & { request: bigint | 'all' }>(),
  rateModel: keyByChain<MarketArgs>(),
  vaultSymbol: keyByChain<VaultArgs>(),
  // indexer reads
  history: keyByChain<HistoryArgs>(),
  transactions: keyByChain<MarketArgs & TransactionsPageArgs>(),
  accountTransactions: keyByWallet<MarketArgs & TransactionsPageArgs>(),
  rewards: keyByWallet<MarketArgs>(),
  indexerMarket: keyByChain<MarketArgs>(),
  // read from the receipt of the transaction, which does not change
  repayForm: keyByChain<RepayFormArgs>(),
  oracleCreatedAt: keyByChain<{ oracleCreationTx: Hash }>(),
  // stETH for one wstETH by an outside price source
  stEthRate: keyByChain<{ wstEth: Address }>(),
  // one guardian contract can serve several markets
  guardianFrontier: keyByChain<GuardianArgs>(),
  // the block of a frontier does not change
  reviewedBlock: keyByChain<GuardianArgs & { frontier: bigint }>(),
  banCounts: keyByChain<MarketArgs>(),
});

// What a Lend transaction can change. The indexer follows the chain with a
// delay, so its reads are refetched too and catch up on a later poll.
export const LEND_TX_REFETCH_SCOPE = [
  lendKeys.market.all,
  lendKeys.position.all,
  lendKeys.wallet.all,
  lendKeys.collateralWallet.all,
  lendKeys.rewards.all,
  lendKeys.transactions.all,
  lendKeys.accountTransactions.all,
  lendKeys.indexerMarket.all,
] as const;

/** every read of the indexer: read again once it lists a transaction sent from here */
export const LEND_INDEXER_REFETCH_SCOPE = [
  lendKeys.history.all,
  lendKeys.rewards.all,
  lendKeys.indexerMarket.all,
  lendKeys.transactions.all,
  lendKeys.accountTransactions.all,
] as const;
