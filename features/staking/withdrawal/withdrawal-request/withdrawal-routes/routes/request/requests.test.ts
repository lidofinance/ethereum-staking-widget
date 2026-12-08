import { countRequests, splitIntoRequests } from './requests';

const LIMITS = { minPerRequest: 10n, maxPerRequest: 100n, maxRequestCount: 3 };

describe('splitIntoRequests', () => {
  it('one request up to the max', () => {
    expect(splitIntoRequests(100n, LIMITS)).toEqual({
      isValid: true,
      requests: [100n],
    });
  });

  it('full requests, then the rest', () => {
    expect(splitIntoRequests(250n, LIMITS)).toEqual({
      isValid: true,
      requests: [100n, 100n, 50n],
    });
  });

  it('more requests than a transaction carries', () => {
    expect(splitIntoRequests(301n, LIMITS)).toEqual({
      isValid: false,
      reason: 'tooManyRequests',
      count: 4,
    });
  });

  it('a last request below the min says what is missing', () => {
    expect(splitIntoRequests(105n, LIMITS)).toEqual({
      isValid: false,
      reason: 'lastRequestTooSmall',
      missing: 5n,
    });
  });

  it('the requests add up to the amount', () => {
    const split = splitIntoRequests(299n, LIMITS);
    expect(split.isValid && split.requests.reduce((a, b) => a + b)).toBe(299n);
  });
});

describe('countRequests', () => {
  it('counts a partial last request', () => {
    expect(countRequests(100n, 100n)).toBe(1);
    expect(countRequests(101n, 100n)).toBe(2);
  });
});
