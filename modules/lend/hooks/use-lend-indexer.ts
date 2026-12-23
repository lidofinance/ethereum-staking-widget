import { skipToken, useQuery } from '@tanstack/react-query';

import { STRATEGY_LAZY } from 'modules/query';
import { useDappStatus } from 'modules/web3';

import {
  getActiveLendDeployment,
  getActiveLendIndexerUrl,
} from '../active-deployment';
import {
  fetchLendHistory,
  fetchLendIndexerMarket,
  fetchLendRewards,
  fetchLendTransactions,
} from '../indexer/client';
import { getLendHistoryWindowStart } from '../indexer/history-range';
import { shouldRetryLendIndexerRead } from '../indexer/retry';
import { lendKeys } from '../query-keys';

import type { Hex } from 'viem';
import type { LendHistoryKind, LendHistoryRange } from '../indexer';

const MS_PER_SECOND = 1000;

const INDEXER_QUERY_OPTIONS = {
  ...STRATEGY_LAZY,
  retry: shouldRetryLendIndexerRead,
};

// undefined without a deployment on the default chain or for an unknown slug
const getLendIndexerReadArgs = (marketSlug: string) => {
  const deployment = getActiveLendDeployment();
  const indexerUrl = getActiveLendIndexerUrl();
  const market = deployment?.markets.find(({ id }) => id === marketSlug);
  return deployment && indexerUrl && market
    ? { chainId: deployment.chainId, indexerUrl, market }
    : undefined;
};

type ReadLendHistoryArgs = {
  indexerUrl: string;
  marketId: Hex;
  kind: LendHistoryKind;
  range: LendHistoryRange;
  signal: AbortSignal;
};

// The indexer returns nothing from before the window, so the value the window
// opens with is read apart; without it the line starts at the first event.
const readLendHistory = async ({ range, ...request }: ReadLendHistoryArgs) => {
  const nowSeconds = Math.floor(Date.now() / MS_PER_SECOND);
  if (range === 'all') {
    const { items } = await fetchLendHistory(request);
    return { nowSeconds, items, itemsBefore: [] };
  }
  const windowStart = getLendHistoryWindowStart(range, nowSeconds);
  const [{ items }, itemsBefore] = await Promise.all([
    fetchLendHistory({
      ...request,
      bounds: { from: windowStart, to: nowSeconds },
    }),
    fetchLendHistory({ ...request, bounds: { from: 0, to: windowStart } }).then(
      (history) => history.items,
      () => [],
    ),
  ]);
  return { nowSeconds, items, itemsBefore };
};

/** the events of a chart series: USD amounts or rates in percent */
export const useLendHistory = (
  marketSlug: string,
  kind: LendHistoryKind,
  range: LendHistoryRange,
) => {
  const readArgs = getLendIndexerReadArgs(marketSlug);

  return useQuery({
    ...INDEXER_QUERY_OPTIONS,
    queryKey: readArgs
      ? lendKeys.history({
          chainId: readArgs.chainId,
          marketId: readArgs.market.marketId,
          kind,
          range,
        })
      : lendKeys.history.all,
    queryFn: readArgs
      ? ({ signal }) =>
          readLendHistory({
            indexerUrl: readArgs.indexerUrl,
            marketId: readArgs.market.marketId,
            kind,
            range,
            signal,
          })
      : skipToken,
  });
};

export type LendTransactionsPageArgs = {
  // indexer action names; every type when empty
  types: readonly string[];
  // from 1
  page: number;
  pageSize: number;
  // only the connected account's rows
  isAccountOnly: boolean;
};

/** one page of the market's transactions, newest first */
export const useLendTransactions = (
  marketSlug: string,
  { types, page, pageSize, isAccountOnly }: LendTransactionsPageArgs,
) => {
  const { address } = useDappStatus();
  const readArgs = getLendIndexerReadArgs(marketSlug);
  const account = isAccountOnly ? address : undefined;
  // what the list is cut by; a page of another list is not shown in its place
  const listScope = [account, ...types].join(',');
  const pageArgs = { types, limit: pageSize, offset: (page - 1) * pageSize };
  const canRead = readArgs && (!isAccountOnly || account);

  const getQueryKey = () => {
    if (!readArgs) return lendKeys.transactions.all;
    const marketArgs = {
      chainId: readArgs.chainId,
      marketId: readArgs.market.marketId,
      ...pageArgs,
    };
    return account
      ? lendKeys.accountTransactions({ ...marketArgs, account })
      : lendKeys.transactions(marketArgs);
  };

  return useQuery({
    ...INDEXER_QUERY_OPTIONS,
    queryKey: getQueryKey(),
    queryFn: canRead
      ? ({ signal }) =>
          fetchLendTransactions({
            indexerUrl: readArgs.indexerUrl,
            marketId: readArgs.market.marketId,
            page: { ...pageArgs, user: account },
            signal,
          })
      : skipToken,
    meta: { listScope },
    // the rows of the page before stay while the next page of the same list loads
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.meta?.listScope === listScope ? previousData : undefined,
  });
};

/** what the connected account earned in the market, in loan token units */
export const useLendRewards = (marketSlug: string) => {
  const { address, isDappActive } = useDappStatus();
  const readArgs = getLendIndexerReadArgs(marketSlug);

  return useQuery({
    ...INDEXER_QUERY_OPTIONS,
    queryKey:
      readArgs && address
        ? lendKeys.rewards({
            chainId: readArgs.chainId,
            account: address,
            marketId: readArgs.market.marketId,
          })
        : lendKeys.rewards.all,
    queryFn:
      readArgs && address
        ? ({ signal }) =>
            fetchLendRewards({
              indexerUrl: readArgs.indexerUrl,
              marketId: readArgs.market.marketId,
              account: address,
              loanDecimals: readArgs.market.loanDecimals,
              signal,
            })
        : skipToken,
    enabled: isDappActive,
  });
};

/** what only the indexer knows about the market: the realized bad debt */
export const useLendIndexerMarket = (marketSlug: string) => {
  const readArgs = getLendIndexerReadArgs(marketSlug);

  return useQuery({
    ...INDEXER_QUERY_OPTIONS,
    queryKey: readArgs
      ? lendKeys.indexerMarket({
          chainId: readArgs.chainId,
          marketId: readArgs.market.marketId,
        })
      : lendKeys.indexerMarket.all,
    queryFn: readArgs
      ? ({ signal }) =>
          fetchLendIndexerMarket({
            indexerUrl: readArgs.indexerUrl,
            marketId: readArgs.market.marketId,
            loanDecimals: readArgs.market.loanDecimals,
            signal,
          })
      : skipToken,
  });
};
