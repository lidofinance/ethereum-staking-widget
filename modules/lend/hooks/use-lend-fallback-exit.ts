import { queryOptions, skipToken } from '@tanstack/react-query';

import { lendKeys } from '../query-keys';
import {
  readLendFallbackExit,
  type LendFallbackExit,
  type LendFallbackExitRequest,
} from '../reads/fallback-exit';
import {
  findLendRevertReason,
  getLendRevertMessage,
} from '../tx/revert-reason';

import type { Address } from 'viem';
import type { LendMarketReadArgs } from './use-lend-market';

// how long a shown exit stands before the form asks the vault again
const EXIT_STALE_TIME_MS = 10_000;

/** what the vault answers for an exit: its figures, or why it refuses */
export type LendFallbackExitAnswer =
  | { status: 'ok'; exit: LendFallbackExit }
  | { status: 'refused'; message: string };

/**
 * What a fallback exit of the account gives now. The form and the checks
 * before the send read one key, so a new answer lands where the form shows
 * it. A revert with a known reason is an answer; any other failure is an
 * error: the node did not say. An answer is not kept after its last reader:
 * the deposit and the market it was read for change.
 */
export const walletLendFallbackExitQueryOptions = (
  readArgs: LendMarketReadArgs | undefined,
  account: Address | undefined,
  request: LendFallbackExitRequest | undefined,
) =>
  queryOptions({
    staleTime: EXIT_STALE_TIME_MS,
    gcTime: 0,
    queryKey:
      readArgs && account && request
        ? lendKeys.fallbackExit({
            chainId: readArgs.deployment.chainId,
            account,
            marketId: readArgs.market.marketId,
            request: request.kind === 'all' ? 'all' : request.assets,
          })
        : lendKeys.fallbackExit.all,
    queryFn:
      readArgs && account && request
        ? async (): Promise<LendFallbackExitAnswer> => {
            try {
              const exit = await readLendFallbackExit({
                publicClient: readArgs.publicClient,
                market: readArgs.market,
                account,
                request,
              });
              return { status: 'ok', exit };
            } catch (error) {
              const reason = findLendRevertReason(error);
              if (!reason) throw error;
              return {
                status: 'refused',
                message: getLendRevertMessage(reason),
              };
            }
          }
        : skipToken,
  });
