import { ceilDiv, positiveDifference } from './units';

export const ST_ETH_RATE_SCALE = 10n ** 27n;

export type StEthRate = {
  wstEthPerStEth: bigint;
  stEthPerWstEth: bigint;
};

const STETH_WRAP_SLACK = 10n;

export const stEthToWstEth = (stEth: bigint, rate: StEthRate): bigint =>
  (stEth * rate.wstEthPerStEth) / ST_ETH_RATE_SCALE;

export const wstEthToStEth = (wstEth: bigint, rate: StEthRate): bigint =>
  (wstEth * rate.stEthPerWstEth) / ST_ETH_RATE_SCALE;

const stEthForWstEth = (wstEth: bigint, rate: StEthRate): bigint =>
  ceilDiv(wstEth * ST_ETH_RATE_SCALE, rate.wstEthPerStEth);

const wstEthForStEth = (stEth: bigint, rate: StEthRate): bigint =>
  ceilDiv(stEth * ST_ETH_RATE_SCALE, rate.stEthPerWstEth);

export const stEthWithdrawInWstEth = (stEth: bigint, rate: StEthRate): bigint =>
  wstEthForStEth(stEth + STETH_WRAP_SLACK, rate);

export const stEthWithdrawnFrom = (wstEth: bigint, rate: StEthRate): bigint =>
  positiveDifference(wstEthToStEth(wstEth, rate), STETH_WRAP_SLACK);

export const stEthDepositInWstEth = (stEth: bigint, rate: StEthRate): bigint =>
  positiveDifference(stEthToWstEth(stEth, rate), STETH_WRAP_SLACK);

export const stEthDepositFor = (wstEth: bigint, rate: StEthRate): bigint =>
  stEthForWstEth(wstEth + STETH_WRAP_SLACK, rate);
