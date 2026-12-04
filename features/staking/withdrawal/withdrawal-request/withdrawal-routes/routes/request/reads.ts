import type { QueryClient } from '@tanstack/react-query';
import invariant from 'tiny-invariant';
import type { Address } from 'viem';
import { WithdrawalQueueAbi } from '@lidofinance/lido-ethereum-sdk/withdraw';
import type { Config } from 'wagmi';

import { getContractAddress } from 'config/networks/contract-address';
import { CONTRACT_NAMES } from 'config/networks/networks-map';
import { TOKENS } from 'consts/tokens';

import {
  available,
  cachedRead,
  errorTexts,
  getClient,
  readAllowance,
  readPublicQuery,
  shareTotalsQuery,
  type PublicQuery,
  type ShareTotals,
  wstethBySteth,
  type TokenOnChain,
} from '../../../../../utils';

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
    ['staking', 'withdrawal-request-limits', chainId],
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

/** paused: no requests at all; bunker: requests are slowed down */
export const readQueueModes = async (wagmiConfig: Config, chainId: number) => {
  const client = getClient(wagmiConfig, chainId);
  const address = getWithdrawalQueueAddress(chainId);
  const [isPaused, isBunker] = await Promise.all([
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
  ]);
  return { isPaused, isBunker };
};

export type QueueModes = Awaited<ReturnType<typeof readQueueModes>>;

/** the request route's status checks: no requests while paused */
export const queueModeChecks = ({ isPaused }: Pick<QueueModes, 'isPaused'>) => [
  available(isPaused ? errorTexts.withdrawal.form.paused() : null),
];

/** the request route's public status */
export const queueModesStatusQuery = (
  wagmiConfig: Config,
  chainId: number,
): PublicQuery<QueueModes> => ({
  queryKey: ['withdrawal-queue-modes', chainId],
  queryFn: () => readQueueModes(wagmiConfig, chainId),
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
