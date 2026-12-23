import { LEND_CONTROLLER_ABI } from '../abi';

import type { PublicClient } from 'viem';
import type { LendMarket } from '../deployments';

/** the bad debt flag of the market at the latest block */
export const readLendHasBadDebt = (
  publicClient: PublicClient,
  market: Pick<LendMarket, 'controller'>,
) =>
  publicClient.readContract({
    address: market.controller,
    abi: LEND_CONTROLLER_ABI,
    functionName: 'hasBadDebt',
  });
