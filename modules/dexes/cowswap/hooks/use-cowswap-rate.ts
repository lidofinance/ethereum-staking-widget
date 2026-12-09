import { parseEther } from 'viem';
import { useQuery } from '@tanstack/react-query';

import { getTokenAddress } from 'config/networks/token-address';
import { STRATEGY_LAZY } from 'consts/react-query-strategies';
import { FetcherError } from 'utils/fetcherError';

import { COWSWAP_API_NETWORKS } from '../consts';
import { getCowswapSellRate } from '../utils';

import type { Token } from 'consts/tokens';

const RATE_SELL_AMOUNT = parseEther('1');
export const COWSWAP_RATE_MAX_RETRIES = 1;

type UseCowswapRateArgs = {
  chainId: number;
  sellToken: Token;
  buyToken: Token;
  /** off: no quote is fetched */
  enabled?: boolean;
};

/** buyToken per 1 sellToken from a CoW quote before fees, 18 decimals */
export const useCowswapRate = ({
  chainId,
  sellToken,
  buyToken,
  enabled = true,
}: UseCowswapRateArgs) => {
  const sellAddress = getTokenAddress(chainId, sellToken);
  const buyAddress = getTokenAddress(chainId, buyToken);
  const isChainSupported = Boolean(COWSWAP_API_NETWORKS[chainId]);

  return useQuery({
    queryKey: ['cowswap-rate', chainId, sellToken, buyToken],
    ...STRATEGY_LAZY,
    // a tab left in the background must not come back with an old rate
    refetchOnWindowFocus: true,
    enabled: enabled && isChainSupported && !!sellAddress && !!buyAddress,
    // a rejected quote will not change on retry
    retry: (failureCount, error) =>
      !(error instanceof FetcherError && error.status < 500) &&
      failureCount < COWSWAP_RATE_MAX_RETRIES,
    queryFn: ({ signal }) => {
      if (!sellAddress || !buyAddress) {
        throw new Error(`${sellToken} or ${buyToken} address is missing`);
      }
      return getCowswapSellRate({
        chainId,
        sellToken: sellAddress,
        buyToken: buyAddress,
        sellAmount: RATE_SELL_AMOUNT,
        signal,
      });
    },
  });
};
