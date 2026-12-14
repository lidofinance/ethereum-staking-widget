import { useCallback, useMemo } from 'react';
import invariant from 'tiny-invariant';
import {
  useQueries,
  useQueryClient,
  type QueryKey,
  type UseQueryResult,
} from '@tanstack/react-query';
import { erc20Abi, type Address } from 'viem';
import { useConfig, useConnection, type Config } from 'wagmi';
import { getPublicClient } from 'wagmi/actions';

import { config } from 'config';
import { TOKENS } from 'consts/tokens';

import { useDappChain } from '../../web3-provider/dapp-chain';
import { getPositionSlots, type PositionSlot } from './token-list';
import type { PositionConverters } from './use-position-converters';

export type CrossStakingChainPositionToken = PositionSlot & {
  balance: bigint;
  // undefined when a rate on the token's path failed or is still loading
  ethValue?: bigint;
  usdValue?: number;
};

export type CrossStakingChainPosition = {
  tokens: CrossStakingChainPositionToken[];
  // sum over tokens with a known ethValue
  totalEthValue: bigint;
  totalUsdValue?: number;
};

type BalanceReadResult = (bigint | undefined)[];

const readSlotBalance = (
  wagmiConfig: Config,
  slot: PositionSlot,
  account: Address,
) => {
  const client = getPublicClient(wagmiConfig, { chainId: slot.chainId });
  invariant(client, `No public client for chain ${slot.chainId}`);

  return slot.token === TOKENS.eth
    ? client.getBalance({ address: account })
    : client.readContract({
        address: slot.tokenAddress,
        abi: erc20Abi,
        functionName: 'balanceOf',
        args: [account],
      });
};

/**
 * Plain `eth_getBalance` and token `balanceOf` calls, no multicall: api/rpc
 * only lets `eth_call` reach allowlisted contracts, and a generic aggregator
 * would open it to arbitrary reads. Calls fired in the same tick are packed
 * by the transport's JSON-RPC batching, one POST per chain.
 *
 * A failed read keeps its `previous` value (undefined if it never loaded).
 * Only a pass where every read fails rejects, so the query can retry.
 */
const readBalances = async (
  wagmiConfig: Config,
  slots: readonly PositionSlot[],
  account: Address,
  previous?: BalanceReadResult,
): Promise<BalanceReadResult> => {
  const settled = await Promise.allSettled(
    slots.map((slot) => readSlotBalance(wagmiConfig, slot, account)),
  );

  const failure = settled.find((read) => read.status === 'rejected');
  if (failure && settled.every((read) => read.status === 'rejected')) {
    throw failure.reason;
  }

  return settled.map((read, index) =>
    read.status === 'fulfilled' ? read.value : previous?.[index],
  );
};

type UseCrossChainBalancesArgs = Pick<
  PositionConverters,
  'toEth' | 'ethToUsd'
> & {
  chainIds: readonly number[];
};

type ChainSlots = {
  chainId: number;
  slots: readonly PositionSlot[];
};

// the chain the user works on is polled; the others change only through the
// user's moves elsewhere: read once, then again on the tx refresh or when stale
const ACTIVE_CHAIN_POLLING_MS = config.PROVIDER_POLLING_INTERVAL * 2;
const OTHER_CHAIN_STALE_MS = 5 * 60 * 1000;

/**
 * ETH, WETH, stETH and wstETH balances of the connected account on every
 * chain in `chainIds`, one query per chain; only the dapp chain polls.
 * Tokens a chain has no address for are skipped; a read that never
 * succeeded (a whole chain included) is dropped rather than shown as zero.
 * Tokens come in chain/token config order; sorting is a view concern of
 * the caller. `data` waits for every chain's first read.
 *
 * The keys sit under `['balance']`, so tx flows that refresh account reads
 * (ACCOUNT_READ_QUERY_KEYS) refresh the position too.
 */
export const useCrossChainBalances = ({
  toEth,
  ethToUsd,
  chainIds,
}: UseCrossChainBalancesArgs) => {
  const { address } = useConnection();
  const { chainId: activeChainId } = useDappChain();
  const wagmiConfig = useConfig();
  const queryClient = useQueryClient();

  const chainSlots = useMemo(
    () =>
      chainIds.flatMap((chainId): ChainSlots[] => {
        const slots = getPositionSlots([chainId]);
        return slots.length > 0 ? [{ chainId, slots }] : [];
      }),
    [chainIds],
  );

  const combine = useCallback(
    (results: UseQueryResult<BalanceReadResult>[]) => {
      const isLoading = results.some((result) => result.isLoading);
      const hasData = results.some((result) => result.data !== undefined);
      const failed = results.length > 0 && results.every((r) => r.error);

      let data: CrossStakingChainPosition | undefined;
      if (!isLoading && hasData) {
        let totalEthValue = 0n;
        const tokens = chainSlots.flatMap(({ slots }, chainIndex) =>
          slots.flatMap((slot, index): CrossStakingChainPositionToken[] => {
            const balance = results[chainIndex]?.data?.[index];
            if (balance === undefined) return [];

            const ethValue = toEth(slot.token, balance, slot.chainId);
            if (ethValue !== undefined) totalEthValue += ethValue;
            const usdValue =
              ethValue === undefined ? undefined : ethToUsd(ethValue);
            return [{ ...slot, balance, ethValue, usdValue }];
          }),
        );
        // from the ETH total, not a sum of per-token floats
        data = {
          tokens,
          totalEthValue,
          totalUsdValue: ethToUsd(totalEthValue),
        };
      }

      return {
        data,
        isLoading,
        isFetching: results.some((result) => result.isFetching),
        error: failed ? results[0].error : null,
      };
    },
    [chainSlots, toEth, ethToUsd],
  );

  return useQueries({
    queries: chainSlots.map(({ chainId, slots }) => {
      const queryKey: QueryKey = [
        'balance',
        'cross-staking-chain-position',
        { account: address, chainId },
      ];
      const isActive = chainId === activeChainId;
      return {
        queryKey,
        enabled: !!address,
        queryFn: () => {
          invariant(address, 'Account is required');
          return readBalances(
            wagmiConfig,
            slots,
            address,
            queryClient.getQueryData<BalanceReadResult>(queryKey),
          );
        },
        staleTime: isActive ? ACTIVE_CHAIN_POLLING_MS : OTHER_CHAIN_STALE_MS,
        refetchInterval: isActive ? ACTIVE_CHAIN_POLLING_MS : false,
      };
    }),
    combine,
  });
};
