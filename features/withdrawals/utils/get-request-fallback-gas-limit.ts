import { config } from 'config';

import { TOKENS_TO_WITHDRAWLS } from '../types/tokens-withdrawable';

type GetRequestFallbackGasLimitArgs = {
  token: TOKENS_TO_WITHDRAWLS;
  isPermit: boolean;
  requestCount: number;
};

export const getRequestFallbackGasLimit = ({
  token,
  isPermit,
  requestCount,
}: GetRequestFallbackGasLimitArgs) => {
  const flow = isPermit ? 'permit' : 'approved';
  const tokenKey = token === TOKENS_TO_WITHDRAWLS.stETH ? 'steth' : 'wsteth';
  const { first, next } =
    config.WITHDRAWAL_QUEUE_REQUEST_FALLBACK_GAS[flow][tokenKey];

  return first + next * BigInt(Math.max(requestCount, 1) - 1);
};
