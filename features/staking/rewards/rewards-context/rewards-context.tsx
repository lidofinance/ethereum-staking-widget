import {
  createContext,
  memo,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
  type PropsWithChildren,
} from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import invariant from 'tiny-invariant';
import { formatEther, type Address } from 'viem';
import { toast } from '@lidofinance/lido-app-ui';
import { useConfig as useWagmiConfig } from 'wagmi';

import { useConfig } from 'config';
import {
  MATOMO_CLICK_EVENTS_TYPES,
  MATOMO_FETCH_EVENTS_TYPES,
} from 'consts/matomo';
import { useMainnetOnlyWagmi } from 'modules/web3';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import {
  fetchRewardsHistory,
  getRewardsHistoryBase,
  type RewardsHistoryFilter,
} from './backend';
import { getRewardsErrorReason } from './errors';
import { downloadRewardsCsv } from './export-csv';
import {
  rewardsHistoryQueryOptions,
  stethBalanceQueryOptions,
  stethEthRateQueryOptions,
} from './queries';
import { toRewardsRow } from './rows';
import { usePage } from './use-page';
import {
  useRewardsAddressValue,
  type RewardsAddressInput,
} from './use-rewards-address-value';
import { useRewardsFilters } from './use-rewards-filters';

export const PAGE_SIZES = [10, 20, 50];

const toFiat = (wei: bigint, price: number) => Number(formatEther(wei)) * price;

const useRewardsValue = (address: Address | null) => {
  const filters = useRewardsFilters();
  const { isIncludeTransfers, isHistoricalPrice, currency, dateSort } = filters;
  // rewards off remotely: no reads, the maintenance state with its reason
  const { disabled: isMaintenance, disabledReason: maintenanceReason } =
    useConfig().externalConfig.products.stake.rewards;
  // no backend configured for this deployment
  const isUnavailable = !getRewardsHistoryBase();

  // another address, filter or page size starts over from the first page;
  // the currency changes amounts only, the page stays
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const { page, setPage } = usePage(
    [address, isIncludeTransfers, isHistoricalPrice, dateSort, pageSize].join(
      ',',
    ),
  );

  const filter: RewardsHistoryFilter | null =
    address && !isMaintenance && !isUnavailable
      ? {
          address,
          currency: currency.id,
          onlyRewards: !isIncludeTransfers,
          archiveRate: isHistoricalPrice,
          sort: dateSort,
        }
      : null;
  const history = useQuery(
    rewardsHistoryQueryOptions(filter, { page, pageSize }),
  );
  const { data } = history;
  const rows = useMemo(() => data?.events.map(toRewardsRow) ?? [], [data]);
  // the history's size, kept through a failed page; another filter starts
  // from page 1, where it is read again
  const knownTotalRef = useRef<number>();
  if (data) knownTotalRef.current = data.totalItems;

  const wagmiConfig = useWagmiConfig();
  const balance = useQuery({
    ...stethBalanceQueryOptions(wagmiConfig, address),
    enabled: !!address && !isMaintenance,
  });
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  const stethEthRate = useQuery({
    ...stethEthRateQueryOptions(publicClientMainnet),
    enabled: !isMaintenance,
  });

  const price = data?.stETHCurrencyPrice[currency.id];
  const stats = {
    balance: balance.data,
    balanceFiat:
      balance.data !== undefined && price !== undefined
        ? toFiat(balance.data, price)
        : undefined,
    rewarded: data ? BigInt(data.totals.ethRewards) : undefined,
    rewardedFiat: data?.totals.currencyRewards
      ? Number(data.totals.currencyRewards)
      : undefined,
    averageApr: data ? Number(data.averageApr) : undefined,
    /** 1 stETH in the chosen currency */
    price,
    /** 1 stETH in ETH */
    stethEthRate: stethEthRate.data,
    isBalanceLoading: balance.isLoading,
  };

  // the whole history: no skip, no limit
  const exportCsv = useMutation({
    mutationFn: async () => {
      invariant(filter, 'export needs an address');
      const { events } = await fetchRewardsHistory(filter);
      downloadRewardsCsv(events, currency);
      trackMatomoEvent(MATOMO_CLICK_EVENTS_TYPES.rewardsExportCSV);
    },
    onError: (error) => {
      console.error(error);
      toast({ title: 'Could not export the history', status: 'error' });
    },
  });

  // once per visit, on the first history that has events
  const isLoadTrackedRef = useRef(false);
  const hasEvents = rows.length > 0;
  useEffect(() => {
    if (!hasEvents || isLoadTrackedRef.current) return;
    isLoadTrackedRef.current = true;
    trackMatomoEvent(MATOMO_FETCH_EVENTS_TYPES.ethRewardsDashboardDownloaded);
  }, [hasEvents]);

  return {
    /** whose history shows: the settled address, not the input as typed */
    address,
    filters,
    isMaintenance,
    maintenanceReason,
    isUnavailable,
    history: {
      rows,
      error: history.error,
      errorReason: history.error ? getRewardsErrorReason(history.error) : null,
      /** nothing to show yet: the first load of this history */
      isLoading: history.isLoading,
      /** the previous page shows while this one loads */
      isPlaceholderData: history.isPlaceholderData,
      retry: () => void history.refetch(),
    },
    stats,
    pagination: {
      page,
      setPage,
      // the last known count while a page fails: the user can page away
      pageCount: Math.max(
        1,
        page + 1,
        Math.ceil((knownTotalRef.current ?? 0) / pageSize),
      ),
      pageSize,
      setPageSize,
    },
    exportCsv: {
      run: () => exportCsv.mutate(),
      isPending: exportCsv.isPending,
    },
  };
};

type RewardsContextValue = ReturnType<typeof useRewardsValue>;

const RewardsContext = createContext<RewardsContextValue | null>(null);
RewardsContext.displayName = 'RewardsContext';

const RewardsAddressContext = createContext<RewardsAddressInput | null>(null);
RewardsAddressContext.displayName = 'RewardsAddressContext';

/** the history, stats and filters of the settled address */
export const useRewards = () => {
  const value = useContext(RewardsContext);
  invariant(value, 'useRewards was used outside the RewardsProvider');
  return value;
};

/** the address input: changes on every keystroke */
export const useRewardsAddress = () => {
  const value = useContext(RewardsAddressContext);
  invariant(value, 'useRewardsAddress was used outside the RewardsProvider');
  return value;
};

type RewardsDataProviderProps = PropsWithChildren<{ address: Address | null }>;

// memo: typing re-renders RewardsProvider, this one waits for the settled
// address
const RewardsDataProvider = memo(
  ({ address, children }: RewardsDataProviderProps) => (
    <RewardsContext.Provider value={useRewardsValue(address)}>
      {children}
    </RewardsContext.Provider>
  ),
);
RewardsDataProvider.displayName = 'RewardsDataProvider';

export const RewardsProvider: FC<PropsWithChildren> = ({ children }) => {
  const addressValue = useRewardsAddressValue();
  return (
    <RewardsAddressContext.Provider value={addressValue}>
      <RewardsDataProvider address={addressValue.address}>
        {children}
      </RewardsDataProvider>
    </RewardsAddressContext.Provider>
  );
};
