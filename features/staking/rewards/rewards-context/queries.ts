import {
  hashKey,
  queryOptions,
  skipToken,
  type QueryKey,
} from '@tanstack/react-query';
import invariant from 'tiny-invariant';
import type { Address, PublicClient } from 'viem';
import { getEnsAddress, normalize } from 'viem/ens';
import { CHAINS } from '@lidofinance/lido-ethereum-sdk/common';
import type { Config } from 'wagmi';

import { PartialCurveAbi } from 'abi/partial-curve-abi';
import { config } from 'config';
import { getContractAddress } from 'config/networks/contract-address';
import { STRATEGY_LAZY } from 'consts/react-query-strategies';
import { TOKENS } from 'consts/tokens';
import { WEI_PER_ETHER } from 'consts/tx';

import { getClient, readTokenBalance } from '../../utils';

import { fetchRewardsHistory, type RewardsHistoryFilter } from './backend';

/** page is 0-based */
export type RewardsHistoryPaging = {
  page: number;
  pageSize: number;
};

const HISTORY_KEY = 'rewards-history';

const filterOfKey = (queryKey: QueryKey) => queryKey[1];

/**
 * A page of the history; none without a filter. The page on screen stays
 * while the next loads, within the same filter only: never stale rows
 */
export const rewardsHistoryQueryOptions = (
  filter: RewardsHistoryFilter | null,
  { page, pageSize }: RewardsHistoryPaging,
) =>
  queryOptions({
    queryKey: [HISTORY_KEY, filter, { page, pageSize }] as const,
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
      hashKey([filterOfKey(previousQuery.queryKey)]) === hashKey([filter])
        ? previous
        : undefined,
    ...STRATEGY_LAZY,
  });

/** the address's stETH on the app's L1, under `balance`: tx flows refresh it */
export const stethBalanceQueryOptions = (
  wagmiConfig: Config,
  address: Address | null,
) =>
  queryOptions({
    queryKey: ['balance', 'rewards-steth', address],
    enabled: !!address,
    queryFn: () => {
      invariant(address, 'the balance needs an address');
      return readTokenBalance(
        wagmiConfig,
        { token: TOKENS.steth, chainId: config.defaultChain },
        address,
      );
    },
    ...STRATEGY_LAZY,
  });

/** what 1 stETH swaps for in ETH on the mainnet Curve pool */
export const stethEthRateQueryOptions = (client: PublicClient | undefined) => {
  const pool = getContractAddress(CHAINS.Mainnet, 'stethCurve');
  return queryOptions({
    queryKey: ['rewards-steth-eth-rate'],
    enabled: !!client && !!pool,
    queryFn: () => {
      invariant(client && pool, 'the rate needs the mainnet pool');
      return client.readContract({
        address: pool,
        abi: PartialCurveAbi,
        functionName: 'get_dy',
        args: [0n, 1n, WEI_PER_ETHER],
      });
    },
    ...STRATEGY_LAZY,
  });
};

/** the address an ENS name points to, on the app's L1; null for none */
export const ensAddressQueryOptions = (
  wagmiConfig: Config,
  name: string | null,
) =>
  queryOptions({
    queryKey: ['rewards-ens-address', name],
    enabled: !!name,
    queryFn: () => {
      invariant(name, 'resolving needs a name');
      return getEnsAddress(getClient(wagmiConfig, config.defaultChain), {
        name: normalize(name),
      });
    },
    ...STRATEGY_LAZY,
    refetchInterval: false,
  });
