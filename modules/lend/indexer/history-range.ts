export const LEND_HISTORY_RANGES = ['1d', '1w', '1m', '1y', 'all'] as const;

export type LendHistoryRange = (typeof LEND_HISTORY_RANGES)[number];

export type LendRangedHistory = Exclude<LendHistoryRange, 'all'>;

export const HOUR_SECONDS = 60 * 60;
export const DAY_SECONDS = 24 * HOUR_SECONDS;
export const WEEK_SECONDS = 7 * DAY_SECONDS;
// a calendar month: this value only names the step
export const MONTH_SECONDS = 30 * DAY_SECONDS;

export const LEND_RANGE_SECONDS: Record<LendRangedHistory, number> = {
  '1d': DAY_SECONDS,
  '1w': 7 * DAY_SECONDS,
  '1m': 31 * DAY_SECONDS,
  '1y': 366 * DAY_SECONDS,
};

/** the bucket size of a chart range */
export const LEND_RANGE_STEP_SECONDS: Record<LendRangedHistory, number> = {
  '1d': HOUR_SECONDS,
  '1w': HOUR_SECONDS,
  '1m': DAY_SECONDS,
  '1y': WEEK_SECONDS,
};

const getMonthStart = (seconds: number, monthShift = 0) => {
  const date = new Date(seconds * 1000);
  return (
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + monthShift, 1) / 1000
  );
};

// The buckets of the indexer: UTC hours and days, weeks from the epoch, calendar months.
export const getBucketStart = (seconds: number, stepSeconds: number) =>
  stepSeconds === MONTH_SECONDS
    ? getMonthStart(seconds)
    : Math.floor(seconds / stepSeconds) * stepSeconds;

export const getNextBucketStart = (bucketStart: number, stepSeconds: number) =>
  stepSeconds === MONTH_SECONDS
    ? getMonthStart(bucketStart, 1)
    : bucketStart + stepSeconds;

export const getPreviousBucketStart = (
  bucketStart: number,
  stepSeconds: number,
) =>
  stepSeconds === MONTH_SECONDS
    ? getMonthStart(bucketStart, -1)
    : bucketStart - stepSeconds;

/** a whole number of buckets back from now, so the indexer keeps the step of the range */
export const getLendHistoryWindowStart = (
  range: LendRangedHistory,
  nowSeconds: number,
) => {
  const stepSeconds = LEND_RANGE_STEP_SECONDS[range];
  const bucketCount = Math.floor(LEND_RANGE_SECONDS[range] / stepSeconds);
  return (
    getBucketStart(nowSeconds, stepSeconds) - (bucketCount - 1) * stepSeconds
  );
};
