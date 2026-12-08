import { useQuery } from '@tanstack/react-query';
import { parseEther } from 'viem';

import { getTokenAddress } from 'config/networks/token-address';
import { STRATEGY_LAZY } from 'consts/react-query-strategies';
import { FetcherError } from 'utils/fetcherError';
import { TOKENS } from 'consts/tokens';
import { COWSWAP_API_NETWORKS } from 'modules/dexes/cowswap/consts';
import { getCowswapSellRate } from 'modules/dexes/cowswap/utils';
import { useDappStatus } from 'modules/web3';

const RATE_SELL_AMOUNT = parseEther('1');
export const COWSWAP_RATE_MAX_RETRIES = 1;

// stETH -> ETH price from a CoW quote before fees, 18 decimals
export const useCowswapStethRate = () => {
  const { chainId } = useDappStatus();
  const stethAddress = getTokenAddress(chainId, TOKENS.steth);
  const ethAddress = getTokenAddress(chainId, TOKENS.eth);
  const isChainSupported = Boolean(COWSWAP_API_NETWORKS[chainId]);

  return useQuery({
    queryKey: ['cowswap-steth-eth-rate', chainId],
    ...STRATEGY_LAZY,
    // a tab left in the background must not come back with an old rate
    refetchOnWindowFocus: true,
    enabled: isChainSupported && !!stethAddress && !!ethAddress,
    // a rejected quote will not change on retry
    retry: (failureCount, error) =>
      !(error instanceof FetcherError && error.status < 500) &&
      failureCount < COWSWAP_RATE_MAX_RETRIES,
    queryFn: ({ signal }) => {
      if (!stethAddress || !ethAddress) {
        throw new Error('stETH or ETH address is missing');
      }
      return getCowswapSellRate({
        chainId,
        sellToken: stethAddress,
        buyToken: ethAddress,
        sellAmount: RATE_SELL_AMOUNT,
        signal,
      });
    },
  });
};
