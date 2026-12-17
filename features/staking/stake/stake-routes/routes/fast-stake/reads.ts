import invariant from 'tiny-invariant';
import { encodeFunctionData, erc20Abi, zeroAddress, type Address } from 'viem';
import { LIDO_L2_CONTRACT_ADDRESSES } from '@lidofinance/lido-ethereum-sdk/common';

import { config } from 'config';
import { LIDO_ADDRESS } from 'config/groups/stake';
import { TOKENS } from 'consts/tokens';
import {
  L2_STAKING_ORACLE_FEED_ABI,
  L2_STAKING_ORACLE_POOL_ABI,
  L2_STAKING_RECEIVER_ABI,
  calcFastStakeEthByWsteth,
  isValidFastStakeRate,
} from 'modules/l2-staking';
import { ESTIMATE_AMOUNT, type FeeEstimateTx } from 'modules/web3';
import { readPublicQuery, type PublicQuery } from 'modules/query';
import { stakingKeys } from 'features/staking/query-keys';

import {
  getClient,
  getTokenAddressOrThrow,
  readAllowance,
  type RouteClients,
} from '../../../../utils';

import type { TokenOnChain } from 'utils/token-on-chain';
import type { QueryClient } from '@tanstack/react-query';
import type { Config } from 'wagmi';

const getStakeReceiver = (chainId: number) => {
  const receiver =
    chainId in LIDO_L2_CONTRACT_ADDRESSES
      ? LIDO_L2_CONTRACT_ADDRESSES[
          chainId as keyof typeof LIDO_L2_CONTRACT_ADDRESSES
        ]?.stakeReceiver
      : undefined;
  invariant(receiver, `No fast stake on chain ${chainId}`);
  return receiver;
};

/**
 * The fast stake rate of an L2: the pool's fee and oracle price, and the
 * pool for its liquidity. Public: what the quotes are computed from
 */
export type FastStakeRate = {
  pool: Address;
  feeRate: bigint;
  price: bigint;
};

export const fastStakeRateQuery = (
  wagmiConfig: Config,
  chainId: number,
): PublicQuery<FastStakeRate> => ({
  queryKey: stakingKeys.stake.fastStake.rate({ chainId }),
  queryFn: async () => {
    const client = getClient(wagmiConfig, chainId);
    const pool = await client.readContract({
      address: getStakeReceiver(chainId),
      abi: L2_STAKING_RECEIVER_ABI,
      functionName: 'getOraclePool',
    });
    const [feeRate, oracle] = await Promise.all([
      client.readContract({
        address: pool,
        abi: L2_STAKING_ORACLE_POOL_ABI,
        functionName: 'getFee',
      }),
      client.readContract({
        address: pool,
        abi: L2_STAKING_ORACLE_POOL_ABI,
        functionName: 'getOracle',
      }),
    ]);
    const price = await client.readContract({
      address: oracle,
      abi: L2_STAKING_ORACLE_FEED_ABI,
      functionName: 'getLatestAnswer',
    });
    // a bad feed answer fails the read, not every quote on it
    invariant(isValidFastStakeRate(feeRate, price), 'Invalid fast stake rate');
    return { pool, feeRate, price };
  },
});

/** the pool's wstETH, valued in ETH at its rate: what can be staked now */
const readFastStakeLiquidity = async (
  queryClient: QueryClient,
  wagmiConfig: Config,
  chainId: number,
) => {
  const { pool, feeRate, price } = await readPublicQuery(
    queryClient,
    fastStakeRateQuery(wagmiConfig, chainId),
  );
  const wstethLiquidity = await getClient(wagmiConfig, chainId).readContract({
    address: getTokenAddressOrThrow(chainId, TOKENS.wsteth),
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: [pool],
  });
  return {
    wstethLiquidity,
    ethLiquidity: calcFastStakeEthByWsteth(wstethLiquidity, feeRate, price),
  };
};

export type FastStakeLiquidity = Awaited<
  ReturnType<typeof readFastStakeLiquidity>
>;

/** the route's public status: the pool's liquidity */
export const fastStakeStatusQuery = ({
  queryClient,
  wagmiConfig,
  tokenIn,
}: RouteClients & {
  tokenIn: TokenOnChain;
}): PublicQuery<FastStakeLiquidity> => ({
  queryKey: stakingKeys.stake.fastStake.liquidity({ chainId: tokenIn.chainId }),
  queryFn: () =>
    readFastStakeLiquidity(queryClient, wagmiConfig, tokenIn.chainId),
});

/** WETH the stake receiver may take from `account` */
export const readWethAllowance = (
  wagmiConfig: Config,
  chainId: number,
  account: Address,
) =>
  readAllowance(
    wagmiConfig,
    { chainId, token: TOKENS.weth },
    account,
    getStakeReceiver(chainId),
  );

/** a representative fast stake, for the chain's L1 data fee quote */
export const fastStakeEstimateTx = (chainId: number): FeeEstimateTx => ({
  account: config.ESTIMATE_ACCOUNT,
  to: getStakeReceiver(chainId),
  data: encodeFunctionData({
    abi: L2_STAKING_RECEIVER_ABI,
    functionName: 'fastStakeReferral',
    args: [zeroAddress, ESTIMATE_AMOUNT, 0n, LIDO_ADDRESS],
  }),
  value: ESTIMATE_AMOUNT,
});
