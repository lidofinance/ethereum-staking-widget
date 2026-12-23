import { formatUnits } from 'viem';

import { useEthUsd } from 'modules/web3';

import { LEND_MARKET_CONTENT } from '../consts';

import type { LendMarketId } from '../routing/pages';

const USDC_DECIMALS = 6;

/** a loan token amount in USD: ETH by the price feed, USDC one to one */
export const useLoanUsdAmount = (marketId: LendMarketId, amount?: bigint) => {
  const isEthLoan = LEND_MARKET_CONTENT[marketId].loanSymbol === 'ETH';
  const { usdAmount: ethUsdAmount, isLoading } = useEthUsd(
    isEthLoan ? amount : undefined,
  );

  if (isEthLoan) return { usdAmount: ethUsdAmount, isLoading };
  return {
    usdAmount:
      amount === undefined
        ? undefined
        : Number(formatUnits(amount, USDC_DECIMALS)),
    isLoading: false,
  };
};
