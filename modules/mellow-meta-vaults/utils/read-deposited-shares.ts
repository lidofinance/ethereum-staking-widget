import {
  isAddressEqual,
  parseEventLogs,
  type Address,
  type Hash,
  type PublicClient,
} from 'viem';

import { SYNC_DEPOSIT_QUEUE_ABI } from '../abi';

type ReadDepositedSharesArgs = {
  publicClient: Pick<PublicClient, 'getTransactionReceipt'>;
  txHash: Hash;
  account: Address;
};

/**
 * The shares a sync queue deposit minted, from its `Deposited` log. Only the
 * sync queue mints at once. Undefined when the read fails.
 */
export const readDepositedShares = async ({
  publicClient,
  txHash,
  account,
}: ReadDepositedSharesArgs): Promise<bigint | undefined> => {
  try {
    const receipt = await publicClient.getTransactionReceipt({ hash: txHash });
    return parseEventLogs({
      abi: SYNC_DEPOSIT_QUEUE_ABI,
      logs: receipt.logs,
      eventName: 'Deposited',
    }).find((log) => isAddressEqual(log.args.account, account))?.args.shares;
  } catch {
    return undefined;
  }
};
