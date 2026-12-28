import { parseAbi } from 'viem';

// The two conversions of wstETH; both round down.
export const LEND_WSTETH_RATE_ABI = parseAbi([
  'function getWstETHByStETH(uint256 stETHAmount) view returns (uint256)',
  'function getStETHByWstETH(uint256 wstETHAmount) view returns (uint256)',
]);
