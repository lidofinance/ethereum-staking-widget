import invariant from 'tiny-invariant';
import type { Address } from 'viem';
import { stethSharesAbi } from '@lidofinance/lido-ethereum-sdk/shares';
import type { Config } from 'wagmi';

import { TOKENS } from 'consts/tokens';

import {
  getClient,
  getTokenAddressOrThrow,
  readTokenBalance,
} from './chain-reads';
import type { PublicQuery } from './public-query';

/** stETH's totals on an L1, on any chain (the SDK reads its own only) */
export type ShareTotals = {
  totalShares: bigint;
  totalEther: bigint;
};

export const shareTotalsQuery = (
  wagmiConfig: Config,
  chainId: number,
): PublicQuery<ShareTotals> => ({
  queryKey: ['share-totals', chainId],
  queryFn: async () => {
    const client = getClient(wagmiConfig, chainId);
    const steth = {
      address: getTokenAddressOrThrow(chainId, TOKENS.steth),
      abi: stethSharesAbi,
    } as const;
    // no multicall: it is not on the RPC proxy's allow-list
    const [totalShares, totalEther] = await Promise.all([
      client.readContract({ ...steth, functionName: 'getTotalShares' }),
      client.readContract({ ...steth, functionName: 'getTotalPooledEther' }),
    ]);
    invariant(totalShares > 0n && totalEther > 0n, 'Invalid share totals');
    return { totalShares, totalEther };
  },
});

// StETH's share math (rounded down), synchronous on cached totals

/** wstETH that wrapping `steth` mints: StETH.getSharesByPooledEth */
export const wstethBySteth = (
  { totalShares, totalEther }: ShareTotals,
  steth: bigint,
) => (steth * totalShares) / totalEther;

/** stETH that unwrapping `wsteth` gives: StETH.getPooledEthByShares */
export const stethByWsteth = (
  { totalShares, totalEther }: ShareTotals,
  wsteth: bigint,
) => (wsteth * totalEther) / totalShares;

/** an account's stETH with its wstETH at the stETH it unwraps to, on an L1 */
export const readStethHoldings = async (
  wagmiConfig: Config,
  chainId: number,
  account: Address,
) => {
  const [steth, wsteth, totals] = await Promise.all([
    readTokenBalance(wagmiConfig, { token: TOKENS.steth, chainId }, account),
    readTokenBalance(wagmiConfig, { token: TOKENS.wsteth, chainId }, account),
    shareTotalsQuery(wagmiConfig, chainId).queryFn(),
  ]);
  return steth + stethByWsteth(totals, wsteth);
};
