import { type Address, parseEther, zeroAddress } from 'viem';
import { z } from 'zod';

import { standardFetcher } from 'utils/standardFetcher';
import { BIGINT_STRING_SCHEMA } from 'utils/zod';

import { COWSWAP_API_NETWORKS, COWSWAP_QUOTE_API } from '../consts';

const RATE_PRECISION = parseEther('1');
export const COWSWAP_QUOTE_TIMEOUT_MS = 5_000;

const COWSWAP_QUOTE_RESPONSE_SCHEMA = z.object({
  quote: z.object({
    sellAmount: BIGINT_STRING_SCHEMA,
    buyAmount: BIGINT_STRING_SCHEMA,
  }),
});

type GetCowswapSellQuoteParams = {
  chainId: number;
  sellToken: Address;
  buyToken: Address;
  sellAmount: bigint;
  signal?: AbortSignal;
};

// both amounts are after network costs and before the partner fee
export type CowswapSellQuote = {
  sellAmount: bigint;
  buyAmount: bigint;
};

export const getCowswapSellQuote = async ({
  chainId,
  sellToken,
  buyToken,
  sellAmount,
  signal,
}: GetCowswapSellQuoteParams): Promise<CowswapSellQuote> => {
  const environment = COWSWAP_API_NETWORKS[chainId];
  if (!environment) {
    throw new Error(`CoW API does not support chain ${chainId}`);
  }
  if (sellAmount === 0n) {
    throw new Error('Sell amount is zero');
  }

  const response = await standardFetcher<unknown>(
    COWSWAP_QUOTE_API(environment),
    {
      method: 'POST',
      body: JSON.stringify({
        sellToken,
        buyToken,
        // a quote does not need a real owner
        from: zeroAddress,
        kind: 'sell',
        sellAmountBeforeFee: sellAmount.toString(),
        priceQuality: 'verified',
        signingScheme: 'eip712',
        onchainOrder: false,
      }),
      timeoutMs: COWSWAP_QUOTE_TIMEOUT_MS,
      signal,
    },
  );

  const { quote } = COWSWAP_QUOTE_RESPONSE_SCHEMA.parse(response);
  const quotedSellAmount = BigInt(quote.sellAmount);
  const quotedBuyAmount = BigInt(quote.buyAmount);
  if (quotedSellAmount === 0n || quotedBuyAmount === 0n) {
    throw new Error('CoW quote has a zero amount');
  }

  return { sellAmount: quotedSellAmount, buyAmount: quotedBuyAmount };
};

// buy amount per 1 sell token after network costs, before partner fee, 18 decimals; matches the CoW widget price line
export const getCowswapSellRate = async (
  params: GetCowswapSellQuoteParams,
): Promise<bigint> => {
  const { buyAmount } = await getCowswapSellQuote(params);
  // the CoW widget divides by the amount before network costs: quote.sellAmount + quote.feeAmount
  return (buyAmount * RATE_PRECISION) / params.sellAmount;
};
