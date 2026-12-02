import { rebasableL2StethAbi } from '@lidofinance/lido-ethereum-sdk/l2';
import type { Config } from 'wagmi';

import { TOKENS } from 'consts/tokens';

import {
  getClient,
  getTokenAddressOrThrow,
  readTokenBalance,
  type RateQuery,
  type ShareTotals,
} from '../../../../utils';
import type { WrapRouteDeps } from '../../types';
import { getWrapTokenOut } from '../../tokens';

/**
 * Bridged stETH's rate on an L2 as share totals (`tokens = shares * rate /
 * 10^decimals`). Read from the stETH contract, which the RPC proxy allows:
 * the tokens of 10^decimals shares are the rate itself
 */
export const l2ShareTotalsQuery = (
  wagmiConfig: Config,
  chainId: number,
): RateQuery<ShareTotals> => ({
  queryKey: ['l2-steth-share-totals', chainId],
  queryFn: async () => {
    const client = getClient(wagmiConfig, chainId);
    const steth = {
      address: getTokenAddressOrThrow(chainId, TOKENS.steth),
      abi: rebasableL2StethAbi,
    } as const;
    const decimals = await client.readContract({
      ...steth,
      functionName: 'TOKEN_RATE_ORACLE_DECIMALS',
    });
    const one = 10n ** BigInt(decimals);
    const rate = await client.readContract({
      ...steth,
      functionName: 'getTokensByShares',
      args: [one],
    });
    if (rate <= 0n) throw new Error('Invalid L2 token rate');
    return { totalShares: one, totalEther: rate };
  },
});

/** the user's balance of what converting tokenIn gives */
export const readBalanceOut = ({
  wagmiConfig,
  tokenIn,
  account,
}: WrapRouteDeps) =>
  readTokenBalance(wagmiConfig, getWrapTokenOut(tokenIn), account);
