import { useEffect, useMemo } from 'react';
import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';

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
import {
  filterPendingByTypes,
  getAwaitedRecord,
  getPendingTransactions,
  getTransactionHashes,
  markPendingRecordsIndexed,
  mergePendingRows,
  useLendPendingRecords,
} from '../pending-transactions';
import { LEND_INDEXER_REFETCH_SCOPE, lendKeys } from '../query-keys';

import type { Hex } from 'viem';
import type { LendHistoryKind, LendHistoryRange } from '../indexer';

const MS_PER_SECOND = 1000;
// how often the indexer is asked for a transaction sent from this browser
const AWAITED_TRANSACTION_POLL_MS = 12_000;
// the newest rows of the account: the first page of its list in the table
const AWAITED_TRANSACTION_PAGE = { types: [], limit: 10, offset: 0 };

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
    ? { chainId: deployment.chainId, core: deployment.core, indexerUrl, market }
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

type LendIndexerReadArgs = ReturnType<typeof getLendIndexerReadArgs>;

/**
 * The transactions this browser keeps for the table. While the indexer does
 * not list a recent one, the sender's newest rows are asked for; once it
 * does, every indexer read is read again.
 */
const useAwaitedLendTransactions = (readArgs: LendIndexerReadArgs) => {
  const queryClient = useQueryClient();
  const pendingRecords = useLendPendingRecords();
  const chainId = readArgs?.chainId;
  const core = readArgs?.core;
  const marketId = readArgs?.market.marketId;
  const getAwaited = () =>
    chainId && core && marketId
      ? getAwaitedRecord(
          pendingRecords,
          { chainId, core, marketId },
          Date.now(),
        )
      : undefined;
  const awaitedAccount = getAwaited()?.account;

  const { data: newestListed } = useQuery({
    ...INDEXER_QUERY_OPTIONS,
    // a function, so the age of the record is checked again after every fetch
    refetchInterval: () => (getAwaited() ? AWAITED_TRANSACTION_POLL_MS : false),
    queryKey:
      readArgs && awaitedAccount
        ? lendKeys.accountTransactions({
            chainId: readArgs.chainId,
            marketId: readArgs.market.marketId,
            account: awaitedAccount,
            ...AWAITED_TRANSACTION_PAGE,
          })
        : lendKeys.accountTransactions.all,
    queryFn:
      readArgs && awaitedAccount
        ? ({ signal }) =>
            fetchLendTransactions({
              indexerUrl: readArgs.indexerUrl,
              marketId: readArgs.market.marketId,
              page: { ...AWAITED_TRANSACTION_PAGE, user: awaitedAccount },
              signal,
            })
        : skipToken,
    // the table reads the same query: it keeps the scope the table gives it
    meta: { listScope: awaitedAccount },
  });

  useEffect(() => {
    if (!newestListed) return;
    const listedHashes = getTransactionHashes(newestListed.items);
    if (!markPendingRecordsIndexed(listedHashes)) return;
    for (const queryKey of LEND_INDEXER_REFETCH_SCOPE) {
      void queryClient.invalidateQueries({ queryKey });
    }
  }, [newestListed, pendingRecords, queryClient]);

  return pendingRecords;
};

/**
 * One page of the market's transactions, newest first. The first page also
 * holds the transactions sent from this browser that the indexer does not
 * list yet.
 */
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
  const pendingRecords = useAwaitedLendTransactions(readArgs);
  const chainId = readArgs?.chainId;
  const core = readArgs?.core;
  const marketId = readArgs?.market.marketId;
  const pendingScope = useMemo(
    () =>
      chainId && core && marketId
        ? { chainId, core, marketId, account }
        : undefined,
    [chainId, core, marketId, account],
  );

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

  const {
    data: listed,
    isError,
    isPlaceholderData,
  } = useQuery({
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

  // the newest rows lead the first page; a page of another list waits for its own
  const showsPending = pageArgs.offset === 0 && !isPlaceholderData;
  const data = useMemo(() => {
    if (!listed || !showsPending || !pendingScope) return listed;
    const pending = filterPendingByTypes(
      getPendingTransactions(pendingRecords, pendingScope),
      types,
    );
    return {
      ...listed,
      items: mergePendingRows(listed.items, pending, {
        limit: pageSize,
        isWholeList: listed.pagination.total <= listed.items.length,
      }),
    };
    // `types` is a new array on every render: the scope of the list names it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listed, showsPending, pendingScope, pendingRecords, listScope, pageSize]);

  return { data, isError, isPlaceholderData };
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
