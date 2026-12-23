import { standardFetcher } from 'utils/standardFetcher';

import {
  LEND_TRANSACTIONS_RESPONSE_SCHEMA,
  isLendRateKind,
  lendHistoryResponseSchema,
  lendIndexerMarketResponseSchema,
  lendRewardsResponseSchema,
  type LendHistoryKind,
} from './schemas';

import type { Address, Hex } from 'viem';
import type { z } from 'zod';

const INDEXER_TIMEOUT_MS = 10_000;

/** the indexer host and the on-chain ID of the market it is asked about */
export type LendIndexerMarketArgs = {
  indexerUrl: string;
  marketId: Hex;
  signal?: AbortSignal;
};

const fetchFromIndexer = async <Schema extends z.ZodType>(
  { indexerUrl, marketId, signal }: LendIndexerMarketArgs,
  path: string,
  schema: Schema,
): Promise<z.output<Schema>> => {
  const body = await standardFetcher<unknown>(
    `${indexerUrl}/api/markets/${marketId}${path}`,
    { timeoutMs: INDEXER_TIMEOUT_MS, signal },
  );
  return schema.parse(body);
};

/** unix seconds; the size of the window sets the bucket size of the answer */
export type LendHistoryBounds = { from: number; to: number };

type FetchLendHistoryArgs = LendIndexerMarketArgs & {
  kind: LendHistoryKind;
  // every event when omitted
  bounds?: LendHistoryBounds;
};

export const buildLendHistoryPath = (
  kind: LendHistoryKind,
  bounds?: LendHistoryBounds,
) => {
  const params = new URLSearchParams();
  if (!isLendRateKind(kind)) params.set('currency', 'USD');
  if (bounds) {
    params.set('from', String(bounds.from));
    params.set('to', String(bounds.to));
  }
  const query = params.toString();
  return query ? `/${kind}?${query}` : `/${kind}`;
};

export const fetchLendHistory = ({
  kind,
  bounds,
  ...market
}: FetchLendHistoryArgs) =>
  fetchFromIndexer(
    market,
    buildLendHistoryPath(kind, bounds),
    lendHistoryResponseSchema(kind),
  );

/** one page of the list, newest first; the types are indexer action names */
export type LendTransactionsPage = {
  user?: Address;
  types?: readonly string[];
  limit: number;
  offset: number;
};

export const buildLendTransactionsPath = ({
  user,
  types = [],
  limit,
  offset,
}: LendTransactionsPage) => {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  // the indexer does not accept an address in upper case
  if (user) params.set('user', user.toLowerCase());
  // several types read as "any of"
  types.forEach((type) => params.append('type', type));
  return `/transactions?${params.toString()}`;
};

type FetchLendTransactionsArgs = LendIndexerMarketArgs & {
  page: LendTransactionsPage;
};

export const fetchLendTransactions = ({
  page,
  ...market
}: FetchLendTransactionsArgs) =>
  fetchFromIndexer(
    market,
    buildLendTransactionsPath(page),
    LEND_TRANSACTIONS_RESPONSE_SCHEMA,
  );

type FetchLendRewardsArgs = LendIndexerMarketArgs & {
  account: Address;
  loanDecimals: number;
};

export const fetchLendRewards = ({
  account,
  loanDecimals,
  ...market
}: FetchLendRewardsArgs) =>
  fetchFromIndexer(
    market,
    `/users/${account.toLowerCase()}/rewards`,
    lendRewardsResponseSchema(loanDecimals),
  );

type FetchLendIndexerMarketArgs = LendIndexerMarketArgs & {
  loanDecimals: number;
};

export const fetchLendIndexerMarket = ({
  loanDecimals,
  ...market
}: FetchLendIndexerMarketArgs) =>
  fetchFromIndexer(market, '', lendIndexerMarketResponseSchema(loanDecimals));
