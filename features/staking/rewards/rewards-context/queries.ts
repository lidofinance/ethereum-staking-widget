import { hashKey, queryOptions, skipToken } from '@tanstack/react-query';
import type { Address, PublicClient } from 'viem';
import { getEnsAddress, normalize } from 'viem/ens';
import { CHAINS } from '@lidofinance/lido-ethereum-sdk/common';
import type { Config } from 'wagmi';

import { PartialCurveAbi } from 'abi/partial-curve-abi';
import { config } from 'config';
import { getContractAddress } from 'config/networks/contract-address';
import { STRATEGY_LAZY, BALANCE_READ_META } from 'modules/query';
import { TOKENS } from 'consts/tokens';
import { WEI_PER_ETHER } from 'consts/tx';
import { stakingKeys } from 'features/staking/query-keys';

import { getClient, readTokenBalance } from '../../utils';

import { fetchRewardsHistory, type RewardsHistoryFilter } from './backend';

/** page is 0-based */
export type RewardsHistoryPaging = {
  page: number;
  pageSize: number;
};

/**
 * A page of the history; none without a filter. The page on screen stays
 * while the next loads, within the same filter only: never stale rows
 */
export const rewardsHistoryQueryOptions = (
  filter: RewardsHistoryFilter | null,
  { page, pageSize }: RewardsHistoryPaging,
) =>
  queryOptions({
    queryKey: stakingKeys.rewards.history({ filter, page, pageSize }),
    queryFn: filter
      ? ({ signal }) =>
          fetchRewardsHistory(
            { ...filter, skip: page * pageSize, limit: pageSize },
            signal,
          )
      : skipToken,
    placeholderData: (previous, previousQuery) =>
      filter &&
      previousQuery &&
      hashKey([previousQuery.queryKey[3].filter]) === hashKey([filter])
        ? previous
        : undefined,
    ...STRATEGY_LAZY,
  });

/** the address's stETH on the app's L1 */
export const stethBalanceQueryOptions = (
  wagmiConfig: Config,
  address: Address | null,
) => {
  const chainId = config.defaultChain;
  return queryOptions({
    queryKey: address
      ? stakingKeys.rewards.stethBalance({ chainId, account: address })
      : stakingKeys.rewards.stethBalance.all,
    queryFn: address
      ? () =>
          readTokenBalance(
            wagmiConfig,
            { token: TOKENS.steth, chainId },
            address,
          )
      : skipToken,
    meta: BALANCE_READ_META,
    ...STRATEGY_LAZY,
  });
};

/** what 1 stETH swaps for in ETH on the mainnet Curve pool */
export const stethEthRateQueryOptions = (client: PublicClient | undefined) => {
  const pool = getContractAddress(CHAINS.Mainnet, 'stethCurve');
  return queryOptions({
    queryKey: stakingKeys.rewards.stethEthRate(),
    queryFn:
      client && pool
        ? () =>
            client.readContract({
              address: pool,
              abi: PartialCurveAbi,
              functionName: 'get_dy',
              args: [0n, 1n, WEI_PER_ETHER],
            })
        : skipToken,
    ...STRATEGY_LAZY,
  });
};

/** the address an ENS name points to, on the app's L1; null for none */
export const ensAddressQueryOptions = (
  wagmiConfig: Config,
  name: string | null,
) =>
  queryOptions({
    queryKey: name
      ? stakingKeys.rewards.ensAddress({ name })
      : stakingKeys.rewards.ensAddress.all,
    queryFn: name
      ? () =>
          getEnsAddress(getClient(wagmiConfig, config.defaultChain), {
            name: normalize(name),
          })
      : skipToken,
    ...STRATEGY_LAZY,
    refetchInterval: false,
  });
