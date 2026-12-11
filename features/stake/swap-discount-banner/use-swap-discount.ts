import { useQuery } from '@tanstack/react-query';
import { parseEther } from 'viem';

import { config } from 'config';
import { getTokenAddress } from 'config/networks/token-address';
import { QA_KEYS } from 'consts/qa-keys';
import { STRATEGY_LAZY } from 'consts/react-query-strategies';
import { TOKENS } from 'consts/tokens';
import { useIsSwapAvailable } from 'features/swap/promo';
import { COWSWAP_API_NETWORKS } from 'modules/dexes/cowswap/consts';
import { getCowswapSellQuote } from 'modules/dexes/cowswap/utils';
import { useDappStatus } from 'modules/web3';

import { getSwapDiscount } from './utils';

const QUOTE_SELL_AMOUNT = parseEther('1');
const MOCK_LS_KEY = QA_KEYS.discountRate;

// QA: the mock value is the market rate, stETH per 1 ETH before fees
if (config.enableQaHelpers && typeof window !== 'undefined') {
  (window as any).setMockDiscountRate = (rate?: number) =>
    rate === undefined
      ? localStorage.removeItem(MOCK_LS_KEY)
      : localStorage.setItem(MOCK_LS_KEY, rate.toString());
}

// discount percent for buying stETH on the swap page, null when it is too small
export const useSwapDiscount = () => {
  const { chainId } = useDappStatus();
  const isSwapAvailable = useIsSwapAvailable();
  // CoW quotes native ETH as WETH
  const wethAddress = getTokenAddress(chainId, TOKENS.weth);
  const stethAddress = getTokenAddress(chainId, TOKENS.steth);
  const isChainSupported = Boolean(COWSWAP_API_NETWORKS[chainId]);

  return useQuery({
    queryKey: ['swap-discount', chainId],
    ...STRATEGY_LAZY,
    enabled:
      isSwapAvailable && isChainSupported && !!wethAddress && !!stethAddress,
    queryFn: async ({ signal }) => {
      if (!wethAddress || !stethAddress) {
        throw new Error('WETH or stETH address is missing');
      }

      const mockRate =
        config.enableQaHelpers && localStorage.getItem(MOCK_LS_KEY);
      const quote = mockRate
        ? { sellAmount: QUOTE_SELL_AMOUNT, buyAmount: parseEther(mockRate) }
        : await getCowswapSellQuote({
            chainId,
            sellToken: wethAddress,
            buyToken: stethAddress,
            sellAmount: QUOTE_SELL_AMOUNT,
            signal,
          });

      return getSwapDiscount({ sellAmountBeforeFee: QUOTE_SELL_AMOUNT, quote });
    },
  });
};
