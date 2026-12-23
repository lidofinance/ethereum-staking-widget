import { ceilDiv } from './units';

// The rate comes from the getters of wstETH, which round down. At 1e27 that
// rounding is far below one wei of the result.
export const STETH_RATE_SCALE = 10n ** 27n;

/** how much of one token `STETH_RATE_SCALE` of the other gives */
export type StEthRate = {
  wstEthPerStEth: bigint;
  stEthPerWstEth: bigint;
};

// stETH moves by whole shares, so a transfer lands one or two wei short.
// Every amount planned through stETH keeps this room.
export const STETH_WRAP_SLACK = 10n;

export const stEthToWstEth = (stEth: bigint, { wstEthPerStEth }: StEthRate) =>
  (stEth * wstEthPerStEth) / STETH_RATE_SCALE;

export const wstEthToStEth = (wstEth: bigint, { stEthPerWstEth }: StEthRate) =>
  (wstEth * stEthPerWstEth) / STETH_RATE_SCALE;

/** the least stETH that `stEthToWstEth` turns into `wstEth` or more */
export const stEthForWstEth = (
  wstEth: bigint,
  { wstEthPerStEth }: StEthRate,
) => (wstEthPerStEth ? ceilDiv(wstEth * STETH_RATE_SCALE, wstEthPerStEth) : 0n);

// the least wstETH that `wstEthToStEth` turns into `stEth` or more
const wstEthForStEth = (stEth: bigint, { stEthPerWstEth }: StEthRate) =>
  stEthPerWstEth ? ceilDiv(stEth * STETH_RATE_SCALE, stEthPerWstEth) : 0n;

/** wstETH to take out of the collateral so that the account gets `stEth` */
export const stEthWithdrawInWstEth = (stEth: bigint, rate: StEthRate) =>
  wstEthForStEth(stEth + STETH_WRAP_SLACK, rate);

/** stETH the account gets, at least, for `wstEth` taken out of the collateral */
export const stEthWithdrawnFrom = (wstEth: bigint, rate: StEthRate) => {
  const stEth = wstEthToStEth(wstEth, rate);
  return stEth > STETH_WRAP_SLACK ? stEth - STETH_WRAP_SLACK : 0n;
};

/** wstETH that reaches the collateral, at least, for a deposit of `stEth` */
export const stEthDepositInWstEth = (stEth: bigint, rate: StEthRate) => {
  const wstEth = stEthToWstEth(stEth, rate);
  return wstEth > STETH_WRAP_SLACK ? wstEth - STETH_WRAP_SLACK : 0n;
};

/** stETH to deposit so that `wstEth` reaches the collateral */
export const stEthDepositFor = (wstEth: bigint, rate: StEthRate) =>
  stEthForWstEth(wstEth + STETH_WRAP_SLACK, rate);
