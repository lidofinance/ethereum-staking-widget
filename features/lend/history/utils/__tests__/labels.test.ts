import {
  formatHistoryAxisTime,
  formatHistoryPointTime,
  isUtcStep,
} from '../labels';

const HOUR = 3600;
const DAY = 24 * HOUR;
const MONTH = 30 * DAY;
// 2026-12-17 00:00:00 UTC
const DAY_START = Date.UTC(2026, 11, 17) / 1000;

describe('formatHistoryAxisTime', () => {
  it('names a day bucket by its UTC day', () => {
    expect(formatHistoryAxisTime(DAY_START, DAY, 31 * DAY)).toBe('Dec 17');
    expect(formatHistoryAxisTime(DAY_START, 7 * DAY, 366 * DAY)).toBe('Dec 17');
  });

  it('names a month bucket by its month', () => {
    expect(formatHistoryAxisTime(DAY_START, MONTH, 800 * DAY)).toBe('Dec 2026');
  });

  it('shows the time within one day and the day in a longer span', () => {
    expect(formatHistoryAxisTime(DAY_START, HOUR, DAY)).toMatch(/^\d{2}:00$/);
    expect(formatHistoryAxisTime(DAY_START, HOUR, 7 * DAY)).toMatch(
      /^Dec 1[67]$/,
    );
  });
});

describe('formatHistoryPointTime', () => {
  it('adds the year to a day and the time to an hour', () => {
    expect(formatHistoryPointTime(DAY_START, DAY)).toBe('Dec 17, 2026');
    expect(formatHistoryPointTime(DAY_START, MONTH)).toBe('Dec 2026');
    expect(formatHistoryPointTime(DAY_START, HOUR)).toMatch(
      /^Dec 1[67], \d{2}:00$/,
    );
  });
});

describe('isUtcStep', () => {
  it('is true from a day up', () => {
    expect(isUtcStep(HOUR)).toBe(false);
    expect(isUtcStep(DAY)).toBe(true);
  });
});
