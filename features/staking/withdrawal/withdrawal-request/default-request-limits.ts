import { parseEther } from 'viem';

/** WithdrawalQueue constants in stETH, shown until read from the contract */
export const DEFAULT_STETH_REQUEST_LIMITS = {
  min: 100n,
  max: parseEther('1000'),
};
