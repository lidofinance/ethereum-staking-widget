import { PARTNER_FEE_PCT } from 'modules/dexes/cowswap';

/** below it a swap is not worth suggesting over staking */
export const SWAP_BANNER_MIN_GAIN_PERCENT = 0.4;

/** how much more stETH a swap gives than staking 1:1, after the Lido fee, in % */
export const getSwapGainPercent = (rate: number) =>
  (rate * (1 - PARTNER_FEE_PCT / 100) - 1) * 100;
