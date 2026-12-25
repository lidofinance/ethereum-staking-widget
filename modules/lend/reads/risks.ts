import { LEND_GUARDIAN_SIGNALS_ABI } from '../abi';
import { DAY_SECONDS } from '../indexer';

import type { Hash, PublicClient } from 'viem';
import type { LendMarket } from '../deployments';

// the RPC proxy serves the logs of at most this many blocks in one request
export const LEND_LOGS_RANGE = 20_000n;
const SECONDS_PER_BLOCK = 12n;
// spare blocks past the week; the count filters by time
const BAN_RANGE_MARGIN = 1_000n;
const BAN_WINDOW_DAYS = 7n;
// how many block reads run at once
const BLOCK_READS_AT_ONCE = 10;
// more blocks to time than this is not a week of bans of one market
const TIMED_BLOCKS_LIMIT = 200;

type GuardianMarket = Pick<LendMarket, 'guardianSignals' | 'marketId'>;

type BlockRange = { fromBlock: bigint; toBlock: bigint };

/** the range cut into parts the RPC proxy serves */
export const getLogRanges = (fromBlock: bigint, toBlock: bigint) => {
  const ranges: BlockRange[] = [];
  for (let start = fromBlock; start <= toBlock; start += LEND_LOGS_RANGE) {
    const end = start + LEND_LOGS_RANGE - 1n;
    ranges.push({ fromBlock: start, toBlock: end < toBlock ? end : toBlock });
  }
  return ranges;
};

/** when the block of the transaction that created the oracle was mined, in seconds */
export const readLendOracleCreatedAt = async (
  publicClient: PublicClient,
  oracleCreationTx: Hash,
) => {
  const { blockNumber } = await publicClient.getTransactionReceipt({
    hash: oracleCreationTx,
  });
  const { timestamp } = await publicClient.getBlock({ blockNumber });
  return Number(timestamp);
};

/** the time up to which a quorum of guardians has reviewed the chain, in seconds; 0 before the first review */
export const readLendQuorumFrontier = async (
  publicClient: PublicClient,
  { guardianSignals }: GuardianMarket,
) =>
  BigInt(
    await publicClient.readContract({
      address: guardianSignals,
      abi: LEND_GUARDIAN_SIGNALS_ABI,
      functionName: 'getQuorumFrontier',
    }),
  );

// The block reported together with the time of the frontier. A guardian
// names the block itself: the lowest one that exists is taken.
const findHeartbeatBlock = async (
  publicClient: PublicClient,
  { guardianSignals }: GuardianMarket,
  frontier: bigint,
  range: BlockRange,
) => {
  const heartbeats = await publicClient.getContractEvents({
    address: guardianSignals,
    abi: LEND_GUARDIAN_SIGNALS_ABI,
    eventName: 'Heartbeat',
    ...range,
  });
  const reported = heartbeats.flatMap(({ args }) =>
    args.timestamp === frontier &&
    args.blockNumber !== undefined &&
    args.blockNumber <= range.toBlock
      ? [args.blockNumber]
      : [],
  );
  return reported.length > 0
    ? reported.reduce((lowest, block) => (block < lowest ? block : lowest))
    : undefined;
};

// the last block mined at the time or before it
const findBlockAt = async (
  publicClient: PublicClient,
  timestamp: bigint,
  latestBlock: bigint,
) => {
  let low = 0n;
  let high = latestBlock;
  while (low < high) {
    const middle = (low + high + 1n) / 2n;
    const block = await publicClient.getBlock({ blockNumber: middle });
    if (block.timestamp <= timestamp) low = middle;
    else high = middle - 1n;
  }
  return low;
};

/**
 * The block the guardians reviewed up to. The frontier is a time: the block
 * comes from the heartbeat that reported it, looked for in the latest blocks
 * first and then from the block of that time. Null before the first review.
 */
export const readLendReviewedBlock = async (
  publicClient: PublicClient,
  market: GuardianMarket,
  frontier: bigint,
): Promise<bigint | null> => {
  if (frontier === 0n) return null;
  const latestBlock = await publicClient.getBlockNumber();
  const recentFrom =
    latestBlock >= LEND_LOGS_RANGE ? latestBlock - LEND_LOGS_RANGE + 1n : 0n;
  const recent = await findHeartbeatBlock(publicClient, market, frontier, {
    fromBlock: recentFrom,
    toBlock: latestBlock,
  });
  if (recent !== undefined) return recent;

  const blockAtFrontier = await findBlockAt(
    publicClient,
    frontier,
    latestBlock,
  );
  const rangeEnd = blockAtFrontier + LEND_LOGS_RANGE - 1n;
  const reported = await findHeartbeatBlock(publicClient, market, frontier, {
    fromBlock: blockAtFrontier,
    toBlock: rangeEnd < latestBlock ? rangeEnd : latestBlock,
  });
  return reported ?? blockAtFrontier;
};

export type LendBanCounts = { today: number; week: number };

type TimedBan = { account: string; timestamp: bigint };

/** the accounts banned in the last day and in the last week before `now`, each counted once */
export const countBannedAccounts = (
  bans: readonly TimedBan[],
  now: bigint,
): LendBanCounts => {
  const countSince = (since: bigint) =>
    new Set(
      bans
        .filter(({ timestamp }) => timestamp >= since)
        .map(({ account }) => account.toLowerCase()),
    ).size;
  const day = BigInt(DAY_SECONDS);
  return {
    today: countSince(now - day),
    week: countSince(now - BAN_WINDOW_DAYS * day),
  };
};

const readBlockTimes = async (
  publicClient: PublicClient,
  blockNumbers: bigint[],
) => {
  const times = new Map<bigint, bigint>();
  for (
    let start = 0;
    start < blockNumbers.length;
    start += BLOCK_READS_AT_ONCE
  ) {
    const blocks = await Promise.all(
      blockNumbers
        .slice(start, start + BLOCK_READS_AT_ONCE)
        .map((blockNumber) => publicClient.getBlock({ blockNumber })),
    );
    for (const { number, timestamp } of blocks) times.set(number, timestamp);
  }
  return times;
};

/** how many accounts the guardians banned in the market in the last day and week */
export const readLendBanCounts = async (
  publicClient: PublicClient,
  { guardianSignals, marketId }: GuardianMarket,
): Promise<LendBanCounts> => {
  const latest = await publicClient.getBlock();
  const span =
    (BAN_WINDOW_DAYS * BigInt(DAY_SECONDS)) / SECONDS_PER_BLOCK +
    BAN_RANGE_MARGIN;
  const fromBlock = latest.number > span ? latest.number - span : 0n;
  const logs = (
    await Promise.all(
      getLogRanges(fromBlock, latest.number).map((range) =>
        publicClient.getContractEvents({
          address: guardianSignals,
          abi: LEND_GUARDIAN_SIGNALS_ABI,
          eventName: 'Banned',
          args: { marketId },
          ...range,
        }),
      ),
    )
  ).flat();

  // a node may send the time of the block with the log
  const untimedBlocks = [
    ...new Set(
      logs
        .filter(({ blockTimestamp }) => !blockTimestamp)
        .map(({ blockNumber }) => blockNumber),
    ),
  ];
  if (untimedBlocks.length > TIMED_BLOCKS_LIMIT) {
    throw new Error('too many ban logs to time');
  }
  const blockTimes = await readBlockTimes(publicClient, untimedBlocks);
  const bans = logs.flatMap(
    ({ args, blockNumber, blockTimestamp }): TimedBan[] => {
      const timestamp = blockTimestamp || blockTimes.get(blockNumber);
      return args.account && timestamp !== undefined
        ? [{ account: args.account, timestamp }]
        : [];
    },
  );
  return countBannedAccounts(bans, latest.timestamp);
};
