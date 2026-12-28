import {
  buildLendHistoryPath,
  buildLendTransactionsPath,
  fetchLendIndexerMarket,
} from '../client';
import {
  MONTH_SECONDS,
  getBucketStart,
  getLendHistoryWindowStart,
  getNextBucketStart,
  getPreviousBucketStart,
} from '../history-range';

const MARKET_ID =
  '0xe4af8961b4e5a779b85d8c461be1007e4b78a7933976e0a5f23121682020de29';
const INDEXER_URL = 'https://indexer.test';

describe('buildLendHistoryPath', () => {
  it('asks for USD on an amount series and not on a rate series', () => {
    expect(buildLendHistoryPath('total-supply')).toBe(
      '/total-supply?currency=USD',
    );
    expect(buildLendHistoryPath('supply-rate')).toBe('/supply-rate');
  });

  it('adds the window when it is set', () => {
    expect(buildLendHistoryPath('borrow-rate', { from: 100, to: 200 })).toBe(
      '/borrow-rate?from=100&to=200',
    );
    expect(buildLendHistoryPath('total-borrow', { from: 0, to: 200 })).toBe(
      '/total-borrow?currency=USD&from=0&to=200',
    );
  });
});

describe('buildLendTransactionsPath', () => {
  it('asks for one page', () => {
    expect(buildLendTransactionsPath({ limit: 10, offset: 20 })).toBe(
      '/transactions?limit=10&offset=20',
    );
  });

  it('sends the account in lower case and every type', () => {
    const user = '0xCF17b63a3D1aaF9aF9eE11123C7e1D1829cd2151';

    expect(
      buildLendTransactionsPath({
        user,
        types: ['Borrow', 'Repay'],
        limit: 25,
        offset: 0,
      }),
    ).toBe(
      `/transactions?limit=25&offset=0&user=${user.toLowerCase()}&type=Borrow&type=Repay`,
    );
  });
});

describe('getLendHistoryWindowStart', () => {
  // 2026-12-23 14:20:00 UTC
  const NOW = 1_798_035_600;

  it('goes back a whole number of buckets from the bucket of now', () => {
    const hourStart = Math.floor(NOW / 3600) * 3600;
    const dayStart = Math.floor(NOW / 86_400) * 86_400;

    expect(getLendHistoryWindowStart('1d', NOW)).toBe(hourStart - 23 * 3600);
    expect(getLendHistoryWindowStart('1w', NOW)).toBe(hourStart - 167 * 3600);
    expect(getLendHistoryWindowStart('1m', NOW)).toBe(dayStart - 30 * 86_400);
  });

  it('steps a year by weeks from the epoch', () => {
    const weekSeconds = 7 * 86_400;
    const weekStart = Math.floor(NOW / weekSeconds) * weekSeconds;

    expect(getLendHistoryWindowStart('1y', NOW)).toBe(
      weekStart - 51 * weekSeconds,
    );
  });
});

describe('getBucketStart', () => {
  it('starts a month bucket on the first UTC day of the month', () => {
    const december = Date.UTC(2026, 11, 1) / 1000;
    const inDecember = Date.UTC(2026, 11, 23, 14) / 1000;

    expect(getBucketStart(inDecember, MONTH_SECONDS)).toBe(december);
    expect(getNextBucketStart(december, MONTH_SECONDS)).toBe(
      Date.UTC(2027, 0, 1) / 1000,
    );
    expect(getPreviousBucketStart(december, MONTH_SECONDS)).toBe(
      Date.UTC(2026, 10, 1) / 1000,
    );
  });
});

describe('fetchLendIndexerMarket', () => {
  const respondWith = (body: unknown, status = 200) =>
    vi.fn(async () => new Response(JSON.stringify(body), { status }));

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads the market from the indexer of the deployment', async () => {
    const fetchMock = respondWith({ risks: { realizedBadDebt: '2' } });
    vi.stubGlobal('fetch', fetchMock);

    const market = await fetchLendIndexerMarket({
      indexerUrl: INDEXER_URL,
      marketId: MARKET_ID,
      loanDecimals: 6,
    });

    expect(market).toEqual({ realizedBadDebt: 2_000_000n });
    expect(fetchMock).toHaveBeenCalledWith(
      `${INDEXER_URL}/api/markets/${MARKET_ID}`,
      expect.anything(),
    );
  });

  it('fails on a response of another shape', async () => {
    vi.stubGlobal('fetch', respondWith({ risks: { realizedBadDebt: null } }));

    await expect(
      fetchLendIndexerMarket({
        indexerUrl: INDEXER_URL,
        marketId: MARKET_ID,
        loanDecimals: 18,
      }),
    ).rejects.toThrow();
  });

  it('fails with the status when the indexer limits the rate', async () => {
    vi.stubGlobal('fetch', respondWith({ error: 'Too many requests' }, 429));

    await expect(
      fetchLendIndexerMarket({
        indexerUrl: INDEXER_URL,
        marketId: MARKET_ID,
        loanDecimals: 18,
      }),
    ).rejects.toMatchObject({ status: 429 });
  });
});
