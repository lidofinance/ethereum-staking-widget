import { buildLendHistorySeries } from '../series';

const HOUR = 3600;
const DAY = 24 * HOUR;
// 2026-12-23 14:20:00 UTC
const NOW = 1_798_035_600;
const HOUR_START = Math.floor(NOW / HOUR) * HOUR;

const event = (blockTime: number, value: number, transactionHash?: string) => ({
  blockTime,
  value,
  transactionHash: (transactionHash ?? null) as `0x${string}` | null,
});

describe('buildLendHistorySeries', () => {
  it('has no points without events', () => {
    const series = buildLendHistorySeries({
      range: '1w',
      nowSeconds: NOW,
      items: [],
      itemsBefore: [],
    });

    expect(series.points).toEqual([]);
  });

  it('fills every hour of a day with the last known value', () => {
    const { points, stepSeconds } = buildLendHistorySeries({
      range: '1d',
      nowSeconds: NOW,
      items: [event(HOUR_START - 2 * HOUR + 60, 7)],
      itemsBefore: [event(HOUR_START - 5 * DAY, 3)],
    });

    expect(stepSeconds).toBe(HOUR);
    expect(points).toHaveLength(24);
    expect(points[0]).toEqual({ time: HOUR_START - 23 * HOUR, value: 3 });
    expect(points[20].value).toBe(3);
    expect(points[21]).toEqual({ time: HOUR_START - 2 * HOUR, value: 7 });
    expect(points[23]).toEqual({ time: HOUR_START, value: 7 });
  });

  it('starts at the first event when nothing is known before the window', () => {
    const { points } = buildLendHistorySeries({
      range: '1d',
      nowSeconds: NOW,
      items: [event(HOUR_START - 3 * HOUR + 10, 5)],
      itemsBefore: [],
    });

    expect(points).toHaveLength(4);
    expect(points[0]).toEqual({ time: HOUR_START - 3 * HOUR, value: 5 });
  });

  it('keeps the last state of a transaction with several events', () => {
    const { points } = buildLendHistorySeries({
      range: '1d',
      nowSeconds: NOW,
      items: [
        event(HOUR_START - HOUR + 5, 1, '0xaa'),
        event(HOUR_START - HOUR + 5, 2, '0xaa'),
      ],
      itemsBefore: [],
    });

    expect(points.map(({ value }) => value)).toEqual([2, 2]);
  });

  it('steps the whole history by its length', () => {
    const firstEventTime = NOW - 40 * DAY;
    const { points, stepSeconds, spanSeconds } = buildLendHistorySeries({
      range: 'all',
      nowSeconds: NOW,
      items: [event(firstEventTime, 10), event(NOW - 10 * DAY, 20)],
      itemsBefore: [],
    });

    expect(stepSeconds).toBe(DAY);
    expect(spanSeconds).toBe(40 * DAY);
    expect(points).toHaveLength(41);
    expect(points[0].value).toBe(10);
    expect(points[points.length - 1].value).toBe(20);
  });

  it('names a week by the time it closes', () => {
    const { points, stepSeconds } = buildLendHistorySeries({
      range: '1y',
      nowSeconds: NOW,
      items: [],
      itemsBefore: [event(1, 4)],
    });

    expect(stepSeconds).toBe(7 * DAY);
    expect(points).toHaveLength(52);
    expect(points[points.length - 1].time).toBe(NOW);
    expect(points[0].time % (7 * DAY)).toBe(7 * DAY - 1);
  });
});
