import { parseEther } from 'viem';

import {
  PARTNER_FEE_BPS,
  SLIPPAGE_TOTAL_BPS,
} from 'modules/dexes/cowswap/consts';

import type { CowswapSellQuote } from 'modules/dexes/cowswap/utils';

const RATE_PRECISION = parseEther('1');
// stETH per 1 ETH before fees; the user keeps about 0.28% after the partner fee
export const SWAP_DISCOUNT_MIN_MARKET_RATE = parseEther('1.006');

type GetSwapDiscountArgs = {
  // ETH amount sent to the quote, before network costs
  sellAmountBeforeFee: bigint;
  quote: CowswapSellQuote;
};

// percent of stETH the user gets above staking, after network costs and the partner fee
export const getSwapDiscount = ({
  sellAmountBeforeFee,
  quote,
}: GetSwapDiscountArgs): number | null => {
  const marketRate = (quote.buyAmount * RATE_PRECISION) / quote.sellAmount;
  if (marketRate < SWAP_DISCOUNT_MIN_MARKET_RATE) return null;

  const buyAmountAfterFee =
    (quote.buyAmount * BigInt(SLIPPAGE_TOTAL_BPS - PARTNER_FEE_BPS)) /
    BigInt(SLIPPAGE_TOTAL_BPS);
  if (buyAmountAfterFee <= sellAmountBeforeFee) return null;

  return (
    (Number(buyAmountAfterFee - sellAmountBeforeFee) /
      Number(buyAmountAfterFee)) *
    100
  );
};
