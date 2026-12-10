import { zeroAddress, type Address } from 'viem';

import { FetcherError } from 'utils/fetcherError';

import {
  COWSWAP_QUOTE_TIMEOUT_MS,
  getCowswapSellQuote,
  getCowswapSellRate,
} from '../get-cowswap-sell-rate';

const SELL_TOKEN: Address = '0x00000000000000000000000000000000000000aa';
const BUY_TOKEN: Address = '0x00000000000000000000000000000000000000bb';
const SELL_AMOUNT = 10n ** 18n;
// live quote for 1 stETH: sellAmount has the network costs taken out
const QUOTED_SELL = '986327961116246777';
const QUOTED_BUY = '997855738204750200';

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const quoteResponse = (sellAmount = QUOTED_SELL, buyAmount = QUOTED_BUY) =>
  jsonResponse({ quote: { sellAmount, buyAmount } });

const params = (
  overrides: Partial<Parameters<typeof getCowswapSellRate>[0]> = {},
) => ({
  chainId: 1,
  sellToken: SELL_TOKEN,
  buyToken: BUY_TOKEN,
  sellAmount: SELL_AMOUNT,
  ...overrides,
});

describe('getCowswapSellRate', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(quoteResponse());
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('posts the quote request to the mainnet CoW API', async () => {
    await getCowswapSellRate(params());

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.cow.fi/mainnet/api/v1/quote');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toMatchObject({
      sellToken: SELL_TOKEN,
      buyToken: BUY_TOKEN,
      kind: 'sell',
      sellAmountBeforeFee: '1000000000000000000',
      from: zeroAddress,
      priceQuality: 'verified',
      signingScheme: 'eip712',
      onchainOrder: false,
    });
  });

  it('does not send a receiver', async () => {
    await getCowswapSellRate(params());

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).not.toHaveProperty(
      'receiver',
    );
  });

  it('uses the API name of the chain', async () => {
    await getCowswapSellRate(params({ chainId: 42161 }));

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.cow.fi/arbitrum_one/api/v1/quote',
    );
  });

  it('returns buyAmount per requested sell amount, 18 decimals', async () => {
    expect(await getCowswapSellRate(params())).toBe(997855738204750200n);
  });

  it('does not divide by the quoted sell amount, which has the network costs taken out', async () => {
    expect(await getCowswapSellRate(params())).toBeLessThan(10n ** 18n);
  });

  it('returns the quoted amounts after network costs', async () => {
    expect(await getCowswapSellQuote(params())).toEqual({
      sellAmount: BigInt(QUOTED_SELL),
      buyAmount: BigInt(QUOTED_BUY),
    });
  });

  it('floors the division', async () => {
    fetchMock.mockResolvedValue(quoteResponse(QUOTED_SELL, '1'));

    expect(await getCowswapSellRate(params({ sellAmount: 3n }))).toBe(
      333333333333333333n,
    );
  });

  it('throws for an unsupported chain without fetching', async () => {
    await expect(
      getCowswapSellRate(params({ chainId: 999999 })),
    ).rejects.toThrow('CoW API does not support chain 999999');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws for a zero sell amount without fetching', async () => {
    await expect(
      getCowswapSellRate(params({ sellAmount: 0n })),
    ).rejects.toThrow('Sell amount is zero');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws when the quoted sell amount is zero', async () => {
    fetchMock.mockResolvedValue(quoteResponse('0', QUOTED_BUY));

    await expect(getCowswapSellQuote(params())).rejects.toThrow('zero amount');
  });

  it('throws when the quoted buy amount is zero', async () => {
    fetchMock.mockResolvedValue(quoteResponse(QUOTED_SELL, '0'));

    await expect(getCowswapSellRate(params())).rejects.toThrow();
  });

  it('throws on a malformed response', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ quote: { sellAmount: 'abc' } }));

    await expect(getCowswapSellRate(params())).rejects.toThrow();
  });

  it('throws on a response without a quote', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));

    await expect(getCowswapSellRate(params())).rejects.toThrow();
  });

  it('propagates an HTTP error', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ description: 'no route found' }, 400),
    );

    await expect(getCowswapSellRate(params())).rejects.toMatchObject({
      status: 400,
    });
  });

  it('propagates a network failure', async () => {
    fetchMock.mockRejectedValue(new Error('network down'));

    await expect(getCowswapSellRate(params())).rejects.toThrow('network down');
  });

  describe('when CoW does not respond', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      // like a browser: never resolves, rejects with the reason on abort
      fetchMock.mockImplementation(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener('abort', () =>
              reject(init.signal?.reason),
            );
          }),
      );
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('rejects with a 500 FetcherError only after the timeout', async () => {
      const onSettled = vi.fn();
      const promise = getCowswapSellRate(params());
      const assertion = expect(promise).rejects.toSatisfy(
        (error: unknown) =>
          error instanceof FetcherError &&
          error.status === 500 &&
          /timed out/.test(error.message),
      );
      promise.then(onSettled, onSettled);

      await vi.advanceTimersByTimeAsync(COWSWAP_QUOTE_TIMEOUT_MS - 1);
      expect(onSettled).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);
      await assertion;
      expect(onSettled).toHaveBeenCalledTimes(1);
    });
  });
});
