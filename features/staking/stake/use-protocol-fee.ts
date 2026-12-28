import invariant from 'tiny-invariant';
import { useQuery } from '@tanstack/react-query';
import { useConfig } from 'wagmi';

import { PartialStakingRouterAbi } from 'abi/partial-staking-router';
import { getContractAddress } from 'config/networks/contract-address';
import { CONTRACT_NAMES } from 'config/networks/networks-map';
import {
  STRATEGY_CONSTANT,
  publicQueryOptions,
  type PublicQuery,
} from 'modules/query';
import { useDappStatus } from 'modules/web3';
import { bnAmountToNumber } from 'utils/bn';
import { stakingKeys } from 'features/staking/query-keys';

import { getClient, getL1ChainOf } from '../utils';

import type { Config } from 'wagmi';

/** the StakingRouter's total fee on staking rewards, 1e18 = 1% */
const publicProtocolFeeQuery = (
  wagmiConfig: Config,
  chainId: number,
): PublicQuery<bigint> => ({
  queryKey: stakingKeys.stake.protocolFee({ chainId }),
  queryFn: async () => {
    const address = getContractAddress(chainId, CONTRACT_NAMES.stakingRouter);
    invariant(address, `No StakingRouter on chain ${chainId}`);
    const [modulesFee, treasuryFee] = await getClient(
      wagmiConfig,
      chainId,
    ).readContract({
      address,
      abi: PartialStakingRouterAbi,
      functionName: 'getStakingFeeAggregateDistribution',
    });
    return modulesFee + treasuryFee;
  },
  strategy: STRATEGY_CONSTANT,
});

const toProtocolFee = (totalFee: bigint) => {
  const totalFeePercent = bnAmountToNumber(totalFee, 18);
  return { totalFeePercent, totalFeeString: totalFeePercent.toFixed(0) };
};

/** an L1 value: on an L2 dapp chain, the fee of the L1 its stETH comes from */
export const useProtocolFee = () => {
  const { chainId } = useDappStatus();
  const wagmiConfig = useConfig();
  return useQuery({
    ...publicQueryOptions(
      publicProtocolFeeQuery(wagmiConfig, getL1ChainOf(chainId)),
    ),
    select: toProtocolFee,
  });
};
