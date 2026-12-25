import { z } from 'zod';

import type { Address } from 'viem';

const DEFILLAMA_PRICES_URL = 'https://coins.llama.fi/prices/current';
const DEFILLAMA_CHAIN = 'ethereum';
const REQUEST_TIMEOUT_MS = 10_000;
// one wstETH is a little over one stETH: a rate far from that is not shown
const MIN_RATE = 0.1;
const MAX_RATE = 10;

const PRICES_SCHEMA = z.object({
  coins: z.record(z.string(), z.object({ price: z.number().positive() })),
});

type Prices = z.infer<typeof PRICES_SCHEMA>['coins'];

// the answer may spell an address in another case than the request
const getPrice = (coins: Prices, coin: string) => {
  const price = Object.entries(coins).find(
    ([key]) => key.toLowerCase() === coin.toLowerCase(),
  )?.[1].price;
  if (price === undefined) throw new Error(`DefiLlama has no price of ${coin}`);
  return price;
};

type DefiLlamaRateArgs = { wstEth: Address; stEth: Address };

/** stETH for one wstETH by the USD prices of DefiLlama; the tokens are those of mainnet */
export const fetchDefiLlamaStEthRate = async (
  { wstEth, stEth }: DefiLlamaRateArgs,
  signal?: AbortSignal,
) => {
  const wstEthCoin = `${DEFILLAMA_CHAIN}:${wstEth}`;
  const stEthCoin = `${DEFILLAMA_CHAIN}:${stEth}`;
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const response = await fetch(
    `${DEFILLAMA_PRICES_URL}/${wstEthCoin},${stEthCoin}`,
    { signal: signal ? AbortSignal.any([signal, timeout]) : timeout },
  );
  if (!response.ok) {
    throw new Error(`DefiLlama request failed (${response.status})`);
  }
  const { coins } = PRICES_SCHEMA.parse(await response.json());
  const rate = getPrice(coins, wstEthCoin) / getPrice(coins, stEthCoin);
  if (!(rate >= MIN_RATE && rate <= MAX_RATE)) {
    throw new Error('DefiLlama prices give an implausible rate');
  }
  return rate;
};
