import type { Address } from 'viem';

import { QuoteMismatchError, verifyQuote } from 'modules/web3';

import { COLLECTOR_CONFIG } from '../consts';
import type {
  AsyncRedeemQueueContract,
  CollectorContract,
  DepositQueueContract,
  SyncDepositQueueContract,
  SyncRedeemQueueContract,
} from '../types/contracts';

export type DepositParams = {
  isDepositPossible: boolean;
  isDepositorWhitelisted: boolean;
  isMerkleProofRequired: boolean;
  asset: string; // address as hex string
  shares: bigint;
  sharesUSDC: bigint;
  assets: bigint;
  assetsUSDC: bigint;
  eta: bigint;
};

export type WithdrawParams = {
  assets: bigint; // e.g. wstETH or USDC amount to receive from redeeming the shares
};

/**
 * What a deposit or a withdrawal gives for what it takes: shares for assets
 * on a deposit, assets for shares on a withdrawal. The form displays one, the
 * transaction re-reads it right before sending and is held to it.
 */
export type VaultQuote = {
  // what the user puts in
  amountIn: bigint;
  // what the Collector says the user gets for it
  amountOut: bigint;
};

type VerifyShownQuoteArgs = {
  /** what the form shows; undefined where it shows none */
  shownQuote: VaultQuote | undefined;
  /** what the send puts in */
  amountIn: bigint;
  /** a fresh read for `amountIn` */
  refreshQuote: () => Promise<VaultQuote>;
};

/**
 * Holds a send to the quote the form shows, see verifyQuote. A quote for
 * another amount passes: the user saw no price for this one. This happens
 * with a debounced input, or a stETH amount converted at another rate.
 */
export const verifyShownQuote = async ({
  shownQuote,
  amountIn,
  refreshQuote,
}: VerifyShownQuoteArgs): Promise<void> => {
  if (!shownQuote || shownQuote.amountIn !== amountIn) return;
  await verifyQuote({ quote: shownQuote, refreshQuote });
};

const PENALTY_DENOMINATOR = 1_000_000n;

/**
 * The amount the sync deposit queue prices once its `penaltyD6` is taken:
 * the queue mints at `priceD18 * (1e6 - penaltyD6) / 1e6`, which gives the
 * shares the full price gives for this amount.
 */
export const applySyncDepositPenalty = (amount: bigint, penaltyD6: bigint) =>
  (amount * (PENALTY_DENOMINATOR - penaltyD6)) / PENALTY_DENOMINATOR;

// the sync queue is the one with a penalty; its ABI is the only one with the getter
export const isSyncDepositQueue = (
  depositQueue: DepositQueueContract,
): depositQueue is SyncDepositQueueContract =>
  depositQueue.abi.some(
    (item) => item.type === 'function' && item.name === 'syncDepositParams',
  );

// the queue's current `penaltyD6`: none for a queue without a penalty
export const readSyncDepositPenalty = async (
  depositQueue: DepositQueueContract,
) =>
  isSyncDepositQueue(depositQueue)
    ? (await depositQueue.read.syncDepositParams())[0]
    : 0n;

type ReadDepositQuoteArgs = {
  collector: CollectorContract;
  depositQueue: DepositQueueContract;
  amount: bigint;
  account: Address;
};

/**
 * The shares a deposit of `amount` into the queue mints, read from the chain.
 * The Collector prices at the oracle report alone, while the sync queue mints
 * at the report price less its current `penaltyD6`: for the sync queue the
 * Collector is asked for the penalised amount, which matches the mint to
 * within the rounding of the price (the queue) or of the amount (here). The
 * form, the pre-send check and every deposit path quote through this one
 * function, so they agree on the penalty.
 */
export const readDepositQuote = async ({
  collector,
  depositQueue,
  amount,
  account,
}: ReadDepositQuoteArgs): Promise<VaultQuote> => {
  const penaltyD6 = await readSyncDepositPenalty(depositQueue);
  const { shares } = (await collector.read.getDepositParams([
    depositQueue.address,
    applySyncDepositPenalty(amount, penaltyD6),
    account,
    COLLECTOR_CONFIG,
  ])) as DepositParams;
  return { amountIn: amount, amountOut: shares };
};

type VerifyDepositQuoteArgs = Omit<ReadDepositQuoteArgs, 'amount'> & {
  /** what the form shows; undefined where it shows none */
  shownQuote: VaultQuote | undefined;
  /** what the send puts in */
  amountIn: bigint;
};

/**
 * Holds a deposit to the quote the form shows. When that quote is for another
 * amount, or there is none, the user saw no penalty: any penalty stops it.
 */
export const verifyDepositQuote = async ({
  shownQuote,
  amountIn,
  ...queueArgs
}: VerifyDepositQuoteArgs): Promise<void> => {
  if (shownQuote?.amountIn !== amountIn) {
    if ((await readSyncDepositPenalty(queueArgs.depositQueue)) > 0n)
      throw new QuoteMismatchError();
    return;
  }
  await verifyShownQuote({
    shownQuote,
    amountIn,
    refreshQuote: () => readDepositQuote({ ...queueArgs, amount: amountIn }),
  });
};

type ReadWithdrawQuoteArgs = {
  collector: CollectorContract;
  redeemQueue: AsyncRedeemQueueContract | SyncRedeemQueueContract;
  shares: bigint;
};

// the assets a redemption of `shares` through the queue pays, read from the chain
export const readWithdrawQuote = async ({
  collector,
  redeemQueue,
  shares,
}: ReadWithdrawQuoteArgs): Promise<VaultQuote> => {
  const { assets } = (await collector.read.getWithdrawalParams([
    shares,
    redeemQueue.address,
    COLLECTOR_CONFIG,
  ])) as WithdrawParams;
  return { amountIn: shares, amountOut: assets };
};
