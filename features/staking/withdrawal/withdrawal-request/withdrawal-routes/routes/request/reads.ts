import invariant from 'tiny-invariant';
import { WithdrawalQueueAbi } from '@lidofinance/lido-ethereum-sdk/withdraw';

import { getContractAddress } from 'config/networks/contract-address';
import { CONTRACT_NAMES } from 'config/networks/networks-map';
import { TOKENS } from 'consts/tokens';
import { available } from 'shared/validation';
import { readPublicQuery, type PublicQuery } from 'modules/query';
import { stakingKeys } from 'features/staking/query-keys';

import {
  cachedRead,
  errorTexts,
  getClient,
  readAllowance,
  shareTotalsQuery,
  type ShareTotals,
  wstethBySteth,
} from '../../../../../utils';

import type { TokenOnChain } from 'utils/token-on-chain';
import type { QueryClient } from '@tanstack/react-query';
import type { Address } from 'viem';
import type { Config } from 'wagmi';

export const getWithdrawalQueueAddress = (chainId: number) => {
  const address = getContractAddress(chainId, CONTRACT_NAMES.withdrawalQueue);
  invariant(address, `No withdrawal queue on chain ${chainId}`);
  return address;
};

/**
 * stETH request limits in wstETH, which the queue unwraps rounding down:
 * the min rounds up so its unwrap still reaches the stETH min
 */
export const toWstethLimits = (
  totals: ShareTotals,
  minSteth: bigint,
  maxSteth: bigint,
) => ({
  min:
    (minSteth * totals.totalShares + totals.totalEther - 1n) /
    totals.totalEther,
  max: wstethBySteth(totals, maxSteth),
});

/** one request's limits in the token withdrawn: contract constants in
 * stETH, read once; wstETH converts them on the cached share totals */
export const readRequestLimits = async (
  queryClient: QueryClient,
  wagmiConfig: Config,
  { chainId, token }: TokenOnChain,
) => {
  const client = getClient(wagmiConfig, chainId);
  const address = getWithdrawalQueueAddress(chainId);
  const [minSteth, maxSteth] = await cachedRead(
    queryClient,
    stakingKeys.withdrawal.requestLimitConstants({ chainId }),
    () =>
      Promise.all([
        client.readContract({
          address,
          abi: WithdrawalQueueAbi,
          functionName: 'MIN_STETH_WITHDRAWAL_AMOUNT',
        }),
        client.readContract({
          address,
          abi: WithdrawalQueueAbi,
          functionName: 'MAX_STETH_WITHDRAWAL_AMOUNT',
        }),
      ]),
    Infinity,
  );
  if (token === TOKENS.steth) return { min: minSteth, max: maxSteth };
  const totals = await readPublicQuery(
    queryClient,
    shareTotalsQuery(wagmiConfig, chainId),
  );
  return toWstethLimits(totals, minSteth, maxSteth);
};

/** paused: no requests at all; bunker: requests are slowed down;
 * unfinalizedSteth: the stETH waiting in the queue */
const readQueueState = async (wagmiConfig: Config, chainId: number) => {
  const client = getClient(wagmiConfig, chainId);
  const address = getWithdrawalQueueAddress(chainId);
  const [isPaused, isBunker, unfinalizedSteth] = await Promise.all([
    client.readContract({
      address,
      abi: WithdrawalQueueAbi,
      functionName: 'isPaused',
    }),
    client.readContract({
      address,
      abi: WithdrawalQueueAbi,
      functionName: 'isBunkerModeActive',
    }),
    client.readContract({
      address,
      abi: WithdrawalQueueAbi,
      functionName: 'unfinalizedStETH',
    }),
  ]);
  return { isPaused, isBunker, unfinalizedSteth };
};

export type QueueState = Awaited<ReturnType<typeof readQueueState>>;

/** the request route's status checks: no requests while paused */
export const queueStateChecks = ({
  isPaused,
}: Pick<QueueState, 'isPaused'>) => [
  available(isPaused ? errorTexts.withdrawal.form.paused() : null),
];

/** the request route's public status */
export const queueStatusQuery = (
  wagmiConfig: Config,
  chainId: number,
): PublicQuery<QueueState> => ({
  queryKey: stakingKeys.withdrawal.queueState({ chainId }),
  queryFn: () => readQueueState(wagmiConfig, chainId),
});

/** what the queue may take from `account` */
export const readQueueAllowance = (
  wagmiConfig: Config,
  tokenIn: TokenOnChain,
  account: Address,
) =>
  readAllowance(
    wagmiConfig,
    tokenIn,
    account,
    getWithdrawalQueueAddress(tokenIn.chainId),
  );
