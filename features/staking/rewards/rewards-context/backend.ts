import type { Address } from 'viem';
import invariant from 'tiny-invariant';
import { z } from 'zod';

import { config } from 'config';
import { API_ROUTES } from 'consts/api';
import { standardFetcher } from 'utils/standardFetcher';
import { BIGINT_STRING_SCHEMA, HASH_SCHEMA } from 'utils/zod';

// The /api/rewards response, as far as the page reads it: unknown keys of
// both backends are dropped. Amounts stay strings: past 2^53 Number breaks

// signed wei, e.g. a negative rebase
const INTEGER_STRING_SCHEMA = z.string().regex(/^-?\d+$/u);

// a decimal the backend serializes from BigDecimal, maybe in exponent form
const DECIMAL_STRING_SCHEMA = z
  .string()
  .regex(/^-?\d+(\.\d+)?([eE][-+]?\d+)?$/u);

// fiat; empty when the backend has no price feed
const FIAT_STRING_SCHEMA = z.union([z.literal(''), DECIMAL_STRING_SCHEMA]);

const EVENT_SCHEMA = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('reward'),
    change: INTEGER_STRING_SCHEMA,
    balance: BIGINT_STRING_SCHEMA,
    currencyChange: FIAT_STRING_SCHEMA,
    blockTime: BIGINT_STRING_SCHEMA,
    logIndex: BIGINT_STRING_SCHEMA,
    apr: DECIMAL_STRING_SCHEMA.nullable(),
  }),
  // a stake (a mint), a transfer, or a withdrawal request
  z.object({
    type: z.enum(['staking', 'transfer', 'withdrawal']),
    direction: z.enum(['in', 'out']),
    change: INTEGER_STRING_SCHEMA,
    balance: BIGINT_STRING_SCHEMA,
    currencyChange: FIAT_STRING_SCHEMA,
    blockTime: BIGINT_STRING_SCHEMA,
    logIndex: BIGINT_STRING_SCHEMA,
    transactionHash: HASH_SCHEMA,
  }),
]);

const REWARDS_HISTORY_SCHEMA = z.object({
  events: z.array(EVENT_SCHEMA),
  totals: z.object({
    /** wei, rewards only */
    ethRewards: INTEGER_STRING_SCHEMA,
    currencyRewards: FIAT_STRING_SCHEMA,
  }),
  averageApr: DECIMAL_STRING_SCHEMA,
  /** by currency id */
  stETHCurrencyPrice: z.record(z.string(), z.number()),
  totalItems: z.number().int().nonnegative(),
});

export type RewardsHistory = z.infer<typeof REWARDS_HISTORY_SCHEMA>;
export type RewardsEvent = RewardsHistory['events'][number];

export type RewardsSort = 'asc' | 'desc';

/** every page of one filter is one history */
export type RewardsHistoryFilter = {
  address: Address;
  currency: string;
  onlyRewards: boolean;
  /** fiat at the price of each event's day, not today's */
  archiveRate: boolean;
  /** by block time; the backend can sort by nothing else */
  sort: RewardsSort;
};

/**
 * Where the history is read: the public backend when its address is set, else
 * the api of the widget; both serve it on the same route. Null in the static
 * IPFS build without a backend, which has no api
 */
export const getRewardsHistoryBase = (): string | null => {
  const backendBase = config.rewardsBackendBasePath?.replace(/\/$/, '');
  if (backendBase) return `${backendBase}/${API_ROUTES.REWARDS}`;
  return config.ipfsMode ? null : `/${API_ROUTES.REWARDS}`;
};

type RewardsHistoryRequest = RewardsHistoryFilter & {
  /** the whole history when omitted */
  skip?: number;
  limit?: number;
};

export const fetchRewardsHistory = async (
  request: RewardsHistoryRequest,
  signal?: AbortSignal,
): Promise<RewardsHistory> => {
  const params = new URLSearchParams();
  Object.entries(request).forEach(([key, value]) => {
    if (value !== undefined) params.append(key, String(value));
  });
  const base = getRewardsHistoryBase();
  invariant(base, 'no rewards backend configured');
  const json = await standardFetcher(`${base}?${params.toString()}`, {
    signal,
  });
  return REWARDS_HISTORY_SCHEMA.parse(json);
};
