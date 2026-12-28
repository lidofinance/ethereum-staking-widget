import {
  DAY_SECONDS,
  HOUR_SECONDS,
  LEND_RANGE_SECONDS,
  LEND_RANGE_STEP_SECONDS,
  MONTH_SECONDS,
  WEEK_SECONDS,
  getBucketStart,
  getLendHistoryWindowStart,
  getNextBucketStart,
  getPreviousBucketStart,
  type LendHistory,
  type LendHistoryRange,
} from 'modules/lend';

type HistoryEvent = LendHistory['items'][number];

export type LendHistoryPoint = {
  // unix seconds the point is named by
  time: number;
  value: number;
};

export type LendHistorySeries = {
  points: LendHistoryPoint[];
  stepSeconds: number;
  spanSeconds: number;
};

const EMPTY_SERIES: LendHistorySeries = {
  points: [],
  stepSeconds: HOUR_SECONDS,
  spanSeconds: HOUR_SECONDS,
};

// the bucket size of the whole history grows with its length
const getAllRangeStep = (spanSeconds: number) => {
  if (spanSeconds <= 2 * DAY_SECONDS) return HOUR_SECONDS;
  if (spanSeconds <= 62 * DAY_SECONDS) return DAY_SECONDS;
  if (spanSeconds <= 2 * 366 * DAY_SECONDS) return WEEK_SECONDS;
  return MONTH_SECONDS;
};

// a bundled call logs several states in one transaction: the last is what it left
const keepLastEventOfTransaction = (events: HistoryEvent[]) =>
  events.filter(({ transactionHash }, index) => {
    return (
      !transactionHash || events[index + 1]?.transactionHash !== transactionHash
    );
  });

type BuildLendHistorySeriesArgs = {
  range: LendHistoryRange;
  nowSeconds: number;
  items: HistoryEvent[];
  // events from before the window: the last one is the value the window opens with
  itemsBefore: HistoryEvent[];
};

/** The indexer skips quiet buckets, so the line is rebuilt on an even bucket grid. */
export const buildLendHistorySeries = ({
  range,
  nowSeconds,
  items,
  itemsBefore,
}: BuildLendHistorySeriesArgs): LendHistorySeries => {
  const events = keepLastEventOfTransaction(
    [...itemsBefore, ...items]
      .map((event, order) => ({ event, order }))
      .sort(
        (left, right) =>
          left.event.blockTime - right.event.blockTime ||
          left.order - right.order,
      )
      .map(({ event }) => event),
  );
  const firstEvent = events[0];
  const lastEvent = events[events.length - 1];
  if (!firstEvent || !lastEvent) return EMPTY_SERIES;

  const isWholeHistory = range === 'all';
  // a chain ahead of the browser clock still shows its last event
  const end = isWholeHistory
    ? Math.max(nowSeconds, lastEvent.blockTime)
    : nowSeconds;
  const spanSeconds = isWholeHistory
    ? Math.max(end - firstEvent.blockTime, HOUR_SECONDS)
    : LEND_RANGE_SECONDS[range];
  const stepSeconds = isWholeHistory
    ? getAllRangeStep(spanSeconds)
    : LEND_RANGE_STEP_SECONDS[range];
  const start = isWholeHistory
    ? getBucketStart(firstEvent.blockTime, stepSeconds)
    : getLendHistoryWindowStart(range, nowSeconds);

  const bucketStarts: number[] = [];
  for (
    let bucketStart = getBucketStart(end, stepSeconds);
    bucketStart >= start;
    bucketStart = getPreviousBucketStart(bucketStart, stepSeconds)
  ) {
    bucketStarts.unshift(bucketStart);
  }

  let lastEventIndex = -1;
  const points: LendHistoryPoint[] = [];
  for (const bucketStart of bucketStarts) {
    // a bucket shows the state it ended with; the current one ends now
    const closesAt = Math.min(
      getNextBucketStart(bucketStart, stepSeconds) - 1,
      end,
    );
    while (
      lastEventIndex + 1 < events.length &&
      events[lastEventIndex + 1].blockTime <= closesAt
    ) {
      lastEventIndex += 1;
    }
    const event = events[lastEventIndex];
    if (!event) continue;
    points.push({
      // a week named by its first day would show a value from up to six days later
      time: stepSeconds === WEEK_SECONDS ? closesAt : bucketStart,
      value: event.value,
    });
  }

  return { points, stepSeconds, spanSeconds };
};
