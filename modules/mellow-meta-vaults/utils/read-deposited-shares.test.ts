import {
  encodeAbiParameters,
  getAbiItem,
  pad,
  toEventSelector,
  type Address,
  type TransactionReceipt,
} from 'viem';

import { SYNC_DEPOSIT_QUEUE_ABI } from '../abi';
import { readDepositedShares } from './read-deposited-shares';

const account = '0xabcdef0123456789abcdef0123456789abcdef01';
const otherAccount = '0x0000000000000000000000000000000000000002';
const queue = '0x0000000000000000000000000000000000000003';
const txHash =
  '0x1111111111111111111111111111111111111111111111111111111111111111';
const blockHash =
  '0x2222222222222222222222222222222222222222222222222222222222222222';

type ReceiptLog = TransactionReceipt['logs'][number];

const depositedEvent = toEventSelector(
  getAbiItem({ abi: SYNC_DEPOSIT_QUEUE_ABI, name: 'Deposited' }),
);

const depositedLog = (owner: Address, shares: bigint): ReceiptLog => ({
  address: queue,
  blockHash,
  blockNumber: 1n,
  logIndex: 0,
  transactionHash: txHash,
  transactionIndex: 0,
  removed: false,
  topics: [depositedEvent, pad(owner), pad(otherAccount)],
  data: encodeAbiParameters(
    [{ type: 'uint224' }, { type: 'uint256' }, { type: 'uint256' }],
    [10n, shares, 1n],
  ),
});

const receipt = (logs: ReceiptLog[]): TransactionReceipt => ({
  blockHash,
  blockNumber: 1n,
  contractAddress: null,
  cumulativeGasUsed: 21_000n,
  effectiveGasPrice: 1n,
  from: account,
  gasUsed: 21_000n,
  logs,
  logsBloom: '0x',
  status: 'success',
  to: queue,
  transactionHash: txHash,
  transactionIndex: 0,
  type: 'eip1559',
});

describe('readDepositedShares', () => {
  it('reads the shares for the requested account when the receipt has several deposits', async () => {
    const getTransactionReceipt = vi.fn(async () =>
      receipt([depositedLog(otherAccount, 3n), depositedLog(account, 7n)]),
    );

    await expect(
      readDepositedShares({
        publicClient: { getTransactionReceipt },
        txHash,
        account,
      }),
    ).resolves.toBe(7n);
    expect(getTransactionReceipt).toHaveBeenCalledWith({ hash: txHash });
  });

  it('returns undefined when no deposit in the receipt belongs to the account', async () => {
    const getTransactionReceipt = vi.fn(async () =>
      receipt([depositedLog(otherAccount, 3n)]),
    );

    await expect(
      readDepositedShares({
        publicClient: { getTransactionReceipt },
        txHash,
        account,
      }),
    ).resolves.toBeUndefined();
  });

  it('returns undefined if the receipt read fails', async () => {
    const getTransactionReceipt = vi
      .fn()
      .mockRejectedValue(new Error('RPC unavailable'));

    await expect(
      readDepositedShares({
        publicClient: { getTransactionReceipt },
        txHash,
        account,
      }),
    ).resolves.toBeUndefined();
  });
});
