import invariant from 'tiny-invariant';
import { stethSharesAbi } from '@lidofinance/lido-ethereum-sdk/shares';

import { TOKENS } from 'consts/tokens';
import { stakingKeys } from 'features/staking/query-keys';

import { getClient, getTokenAddressOrThrow } from './chain-reads';

import type { Config } from 'wagmi';
import type { PublicQuery } from 'modules/query';

/** stETH's totals on an L1, on any chain (the SDK reads its own only) */
export type ShareTotals = {
  totalShares: bigint;
  totalEther: bigint;
};

export const shareTotalsQuery = (
  wagmiConfig: Config,
  chainId: number,
): PublicQuery<ShareTotals> => ({
  queryKey: stakingKeys.shares.totals({ chainId }),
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
