import { getAddress } from 'viem';

import {
  LEND_LOGS_RANGE,
  countBannedAccounts,
  getLogRanges,
  readLendBanCounts,
  readLendOracleCreatedAt,
  readLendReviewedBlock,
} from '../reads/risks';

import type { Hex, PublicClient } from 'viem';

const GUARDIAN = getAddress('0x00000000000000000000000000000000000000c0');
const ALICE = getAddress('0x00000000000000000000000000000000000000a1');
const BOB = getAddress('0x00000000000000000000000000000000000000b2');
const MARKET_ID: Hex = `0x${'11'.repeat(32)}`;
const MARKET = { guardianSignals: GUARDIAN, marketId: MARKET_ID };
const DAY = 86_400n;
const NOW = 1_800_000_000n;

type EventsRequest = { eventName: string; fromBlock: bigint; toBlock: bigint };

const clientOf = (overrides: object) => overrides as unknown as PublicClient;

describe('getLogRanges', () => {
  it('cuts a range into parts the proxy serves, without gaps or overlaps', () => {
    expect(getLogRanges(1n, 2n * LEND_LOGS_RANGE + 5n)).toEqual([
      { fromBlock: 1n, toBlock: LEND_LOGS_RANGE },
      { fromBlock: LEND_LOGS_RANGE + 1n, toBlock: 2n * LEND_LOGS_RANGE },
      {
        fromBlock: 2n * LEND_LOGS_RANGE + 1n,
        toBlock: 2n * LEND_LOGS_RANGE + 5n,
      },
    ]);
  });

  it('keeps a range of one block', () => {
    expect(getLogRanges(7n, 7n)).toEqual([{ fromBlock: 7n, toBlock: 7n }]);
  });
});

describe('countBannedAccounts', () => {
  it('counts an account once in the day and in the week', () => {
    const bans = [
      { account: ALICE, timestamp: NOW - 10n },
      { account: ALICE.toLowerCase(), timestamp: NOW - 20n },
      { account: BOB, timestamp: NOW - 2n * DAY },
      { account: BOB, timestamp: NOW - 8n * DAY },
    ];

    expect(countBannedAccounts(bans, NOW)).toEqual({ today: 1, week: 2 });
  });

  it('counts none without bans', () => {
    expect(countBannedAccounts([], NOW)).toEqual({ today: 0, week: 0 });
  });
});

describe('readLendOracleCreatedAt', () => {
  it('is the time of the block of the creation transaction', async () => {
    const publicClient = clientOf({
      getTransactionReceipt: async () => ({ blockNumber: 5n }),
      getBlock: async ({ blockNumber }: { blockNumber: bigint }) => ({
        timestamp: blockNumber === 5n ? NOW : 0n,
      }),
    });

    expect(await readLendOracleCreatedAt(publicClient, MARKET_ID)).toBe(
      Number(NOW),
    );
  });
});

describe('readLendReviewedBlock', () => {
  const LATEST = 100_000n;

  it('is null before the first review', async () => {
    expect(await readLendReviewedBlock(clientOf({}), MARKET, 0n)).toBeNull();
  });

  it('takes the block of the heartbeat that reported the frontier', async () => {
    const requests: EventsRequest[] = [];
    const publicClient = clientOf({
      getBlockNumber: async () => LATEST,
      getContractEvents: async (request: EventsRequest) => {
        requests.push(request);
        return [
          { args: { timestamp: NOW - 12n, blockNumber: 99_998n } },
          { args: { timestamp: NOW, blockNumber: 99_999n } },
        ];
      },
    });

    expect(await readLendReviewedBlock(publicClient, MARKET, NOW)).toBe(
      99_999n,
    );
    expect(requests).toHaveLength(1);
    expect(requests[0].toBlock - requests[0].fromBlock).toBe(
      LEND_LOGS_RANGE - 1n,
    );
  });

  it('takes the lowest reported block and skips one that does not exist yet', async () => {
    const publicClient = clientOf({
      getBlockNumber: async () => LATEST,
      getContractEvents: async () => [
        { args: { timestamp: NOW, blockNumber: LATEST + 1n } },
        { args: { timestamp: NOW, blockNumber: 99_999n } },
        { args: { timestamp: NOW, blockNumber: 99_990n } },
      ],
    });

    expect(await readLendReviewedBlock(publicClient, MARKET, NOW)).toBe(
      99_990n,
    );
  });

  it('does not take a reported block above the blocks that were searched', async () => {
    // block n was mined at n * 12
    const frontier = 99_000n * 12n;
    const publicClient = clientOf({
      getBlockNumber: async () => LATEST,
      getBlock: async ({ blockNumber }: { blockNumber: bigint }) => ({
        timestamp: blockNumber * 12n,
      }),
      getContractEvents: async () => [
        { args: { timestamp: frontier, blockNumber: LATEST + 1n } },
      ],
    });

    expect(await readLendReviewedBlock(publicClient, MARKET, frontier)).toBe(
      99_000n,
    );
  });

  it('finds the heartbeat of an older frontier from the block of its time', async () => {
    const frontier = 50_000n * 12n;
    const publicClient = clientOf({
      getBlockNumber: async () => LATEST,
      getBlock: async ({ blockNumber }: { blockNumber: bigint }) => ({
        timestamp: blockNumber * 12n,
      }),
      getContractEvents: async ({ fromBlock }: EventsRequest) =>
        fromBlock === 50_000n
          ? [{ args: { timestamp: frontier, blockNumber: 50_003n } }]
          : [],
    });

    expect(await readLendReviewedBlock(publicClient, MARKET, frontier)).toBe(
      50_003n,
    );
  });

  it('falls back to the block mined at the time of an older frontier', async () => {
    // block n was mined at n * 12
    const frontier = 50_000n * 12n + 5n;
    const requests: EventsRequest[] = [];
    const publicClient = clientOf({
      getBlockNumber: async () => LATEST,
      getBlock: async ({ blockNumber }: { blockNumber: bigint }) => ({
        timestamp: blockNumber * 12n,
      }),
      getContractEvents: async (request: EventsRequest) => {
        requests.push(request);
        return [];
      },
    });

    expect(await readLendReviewedBlock(publicClient, MARKET, frontier)).toBe(
      50_000n,
    );
    expect(requests[1].fromBlock).toBe(50_000n);
    expect(requests[1].toBlock).toBe(50_000n + LEND_LOGS_RANGE - 1n);
  });
});

describe('readLendBanCounts', () => {
  it('reads a week of bans in parts and times the logs that carry no time', async () => {
    const latest = { number: 200_000n, timestamp: NOW };
    const requests: EventsRequest[] = [];
    const blockReads: bigint[] = [];
    const publicClient = clientOf({
      getBlock: async (args?: { blockNumber: bigint }) => {
        if (!args) return latest;
        blockReads.push(args.blockNumber);
        return { number: args.blockNumber, timestamp: NOW - 3n * DAY };
      },
      getContractEvents: async (request: EventsRequest) => {
        requests.push(request);
        // every part answers the same two logs: an account is still counted once
        return [
          {
            args: { account: ALICE },
            blockNumber: 1n,
            blockTimestamp: NOW - 5n,
          },
          { args: { account: BOB }, blockNumber: 2n, blockTimestamp: null },
        ];
      },
    });

    const counts = await readLendBanCounts(publicClient, MARKET);

    expect(counts).toEqual({ today: 1, week: 2 });
    // 7 days of 12 second blocks and the margin: 51 400 blocks in three parts
    expect(requests.map(({ fromBlock }) => fromBlock)).toEqual([
      148_600n,
      168_600n,
      188_600n,
    ]);
    expect(requests.at(-1)?.toBlock).toBe(latest.number);
    expect(requests.every(({ eventName }) => eventName === 'Banned')).toBe(
      true,
    );
    expect(blockReads).toEqual([2n]);
  });

  it('reads a chain shorter than a week from its first block', async () => {
    const requests: EventsRequest[] = [];
    const publicClient = clientOf({
      getBlock: async () => ({ number: 500n, timestamp: NOW }),
      getContractEvents: async (request: EventsRequest) => {
        requests.push(request);
        return [];
      },
    });

    expect(await readLendBanCounts(publicClient, MARKET)).toEqual({
      today: 0,
      week: 0,
    });
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({ fromBlock: 0n, toBlock: 500n });
  });

  it('gives up when the logs name more blocks to time than a week of bans has', async () => {
    const publicClient = clientOf({
      getBlock: async () => ({ number: 500n, timestamp: NOW }),
      getContractEvents: async () =>
        Array.from({ length: 201 }, (_, index) => ({
          args: { account: ALICE },
          blockNumber: BigInt(index),
        })),
    });

    await expect(readLendBanCounts(publicClient, MARKET)).rejects.toThrow(
      'too many',
    );
  });
});
