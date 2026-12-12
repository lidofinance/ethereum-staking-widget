import { WSTETH_REFERRAL_STAKER } from '@lidofinance/lido-ethereum-sdk/common';

/** the SDK knows the staker on some L1s only: elsewhere no ETH to wstETH */
export const hasWstethReferralStaker = (chainId: number) =>
  !!(WSTETH_REFERRAL_STAKER as Partial<Record<number, string>>)[chainId];
