import { withTimeout } from 'viem';

import { getActiveLendDeployment } from '../active-deployment';
import { getLendReceiptRows } from './receipt-rows';
import { savePendingRecord } from './storage';

import type { Address, Hash, PublicClient, TransactionReceipt } from 'viem';

const MS_PER_SECOND = 1000;
const BLOCK_TIME_TIMEOUT_MS = 3000;
const RECEIPT_TIMEOUT_MS = 30_000;

const getNowSeconds = () => Math.floor(Date.now() / MS_PER_SECOND);

// the time is only shown and sorted by, so a failed read falls back to now
const readBlockTime = async (
  publicClient: PublicClient,
  blockNumber: bigint,
) => {
  try {
    const block = await withTimeout(
      () => publicClient.getBlock({ blockNumber }),
      { timeout: BLOCK_TIME_TIMEOUT_MS },
    );
    return Number(block.timestamp);
  } catch (error) {
    console.warn('[lend] block time read failed', error);
    return getNowSeconds();
  }
};

type RecordLendTransactionArgs = {
  publicClient: PublicClient;
  chainId: number;
  account: Address;
  txHash: Hash;
  // the receipt when the sender reported it, or a read of it that may give
  // none; read by the hash otherwise
  receipt?: TransactionReceipt | Promise<TransactionReceipt | undefined>;
};

/**
 * Keeps the rows of a mined transaction for the transactions table, which
 * shows them until the indexer lists them. Display only: never rejects.
 */
export const recordLendTransaction = async ({
  publicClient,
  chainId,
  account,
  txHash,
  receipt,
}: RecordLendTransactionArgs) => {
  try {
    const deployment = getActiveLendDeployment();
    if (!deployment || deployment.chainId !== chainId) return;
    const mined =
      (await receipt) ??
      (await publicClient.waitForTransactionReceipt({
        hash: txHash,
        timeout: RECEIPT_TIMEOUT_MS,
      }));
    if (mined.status !== 'success') return;

    // the rows do not depend on the time: it is read only when there are any
    const readRows = (blockTimeSeconds: number) =>
      deployment.markets.flatMap((market) => {
        const rows = getLendReceiptRows(
          mined,
          { core: deployment.core, ...market },
          blockTimeSeconds,
        );
        return rows.length > 0 ? [{ marketId: market.marketId, rows }] : [];
      });
    if (readRows(0).length === 0) return;

    const blockTime = await readBlockTime(publicClient, mined.blockNumber);
    for (const { marketId, rows } of readRows(blockTime)) {
      savePendingRecord({
        chainId,
        core: deployment.core,
        marketId,
        account,
        hash: mined.transactionHash,
        addedAt: Date.now(),
        rows,
      });
    }
  } catch (error) {
    console.warn('[lend] the transaction was not recorded', txHash, error);
  }
};
