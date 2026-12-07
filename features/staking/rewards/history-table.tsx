import { useState, type ReactNode } from 'react';
import {
  Body,
  Button,
  Checkbox,
  EmptyState,
  IconCloudDownload,
  Pagination,
  Select,
  Spinner,
  Stack,
  Table,
  TextLink,
  type TableColumn,
} from '@lidofinance/lido-app-ui';

import { FormatPercent, FormatPrice, FormatToken } from 'shared/formatters';
import { useIsMobile } from 'shared/hooks';
import { formatBlockchainTimestamp } from 'utils/format-blockchain-timestamp';
import { extractErrorMessage } from 'utils/extractErrorMessage';

import { STAKE_PATH } from '../routing';

import {
  CURRENCIES,
  PAGE_SIZES,
  useRewards,
  type Currency,
  type RewardsErrorReason,
  type RewardsRow,
} from './rewards-context';
import { HistoryFrame, HistoryState, ToolbarActions } from './styles';

const CURRENCY_OPTIONS = CURRENCIES.map(({ id, code }) => ({
  value: id,
  label: code,
}));

const SDK_REWARDS_URL =
  'https://lidofinance.github.io/lido-ethereum-sdk/modules/rewards/#get-rewards-from-subgraph';

const rowKey = (row: RewardsRow) => row.key;

// the sign shown apart: the formatters take the absolute value
const signOf = (value: number | bigint) =>
  value > 0 ? '+' : value < 0 ? '-' : '';
const abs = (value: bigint) => (value < 0n ? -value : value);

const renderDate = (row: RewardsRow) => (
  <Body as="span" color="secondary">
    {formatBlockchainTimestamp(row.blockTime)}
  </Body>
);

const renderChange = (row: RewardsRow) => (
  <Body
    as="span"
    weight="semibold"
    color={row.change < 0n ? 'error' : 'success'}
  >
    {signOf(row.change)}
    <FormatToken amount={abs(row.change)} symbol="stETH" maxDecimalDigits={8} />
  </Body>
);

const renderCurrencyChange = (row: RewardsRow, currency: Currency) => (
  <>
    {row.currencyChange !== null && signOf(row.currencyChange)}
    <FormatPrice
      amount={row.currencyChange === null ? null : Math.abs(row.currencyChange)}
      currency={currency.code}
    />
  </>
);

const getColumns = (currency: Currency): TableColumn<RewardsRow>[] => [
  {
    key: 'date',
    header: 'Date',
    sortable: true,
    render: renderDate,
  },
  {
    key: 'type',
    header: 'Type',
    width: 120,
    render: (row) => row.label,
  },
  {
    key: 'change',
    header: 'Change',
    align: 'right',
    width: 180,
    render: renderChange,
  },
  {
    key: 'currencyChange',
    header: `${currency.symbol} Change`,
    align: 'right',
    width: 110,
    render: (row) => renderCurrencyChange(row, currency),
  },
  {
    key: 'apr',
    header: 'APR',
    align: 'right',
    width: 100,
    render: (row) => (
      <FormatPercent value={row.apr} decimals="percent" fractionDigits={2} />
    ),
  },
  {
    key: 'balance',
    header: 'stETH Balance',
    align: 'right',
    width: 132,
    render: (row) => <FormatToken amount={row.balance} maxDecimalDigits={8} />,
  },
];

// a phone: two lines a row, no APR and balance
const getMobileColumns = (currency: Currency): TableColumn<RewardsRow>[] => [
  {
    key: 'date',
    header: 'Date',
    render: (row) => (
      <Stack as="span" gap={0} align="start">
        {renderDate(row)}
        <Body as="span">{row.label}</Body>
      </Stack>
    ),
  },
  {
    key: 'change',
    header: 'Change',
    align: 'right',
    render: (row) => (
      <Stack as="span" gap={0} align="end">
        {renderChange(row)}
        <Body as="span">{renderCurrencyChange(row, currency)}</Body>
      </Stack>
    ),
  },
];

const errorDescription = (
  reason: RewardsErrorReason,
  error: unknown,
): ReactNode => {
  switch (reason) {
    case 'rateLimited':
      return 'API rate limit exceeded. Please, try again later.';
    case 'serviceDown':
      return 'Failed to fetch data from the Subgraph. Maintainers are notified and working on a fix.';
    case 'tooManyTransfers':
      return (
        <>
          This address has reached the limit for parsed stETH transfers. Fetch
          rewards directly from the Lido Subgraph with the{' '}
          <TextLink href={SDK_REWARDS_URL}>
            Rewards module of the Lido Ethereum SDK
          </TextLink>
          .
        </>
      );
    default:
      return extractErrorMessage(error);
  }
};

const HistoryEmpty = () => {
  const { history, isMaintenance, maintenanceReason, isUnavailable } =
    useRewards();

  if (isUnavailable)
    return (
      <EmptyState
        title="Rewards are not available right now"
        description="The reward history service is not available. Please check back later."
      />
    );
  if (isMaintenance)
    return (
      <EmptyState
        title="Under maintenance"
        description={
          maintenanceReason ??
          'The reward history service is currently undergoing maintenance.'
        }
      />
    );
  if (history.errorReason)
    return (
      <EmptyState
        title="Could not load the history"
        description={errorDescription(history.errorReason, history.error)}
        action={
          <Button size="small" variant="outline" onClick={history.retry}>
            Try again
          </Button>
        }
      />
    );
  if (history.isLoading) return <Spinner size="lg" label="Loading rewards" />;
  return (
    <EmptyState
      title="No rewards yet"
      description={
        <>
          Stake ETH to start earning rewards.
          <br />
          Your rewards will appear here.
        </>
      }
      action={
        <Button size="small" href={STAKE_PATH.stake}>
          Start staking
        </Button>
      }
    />
  );
};

const Toolbar = () => {
  const { filters, exportCsv, history } = useRewards();

  return (
    // the table's toolbar row spreads these two apart
    <>
      <Stack
        direction="row"
        wrap
        align="center"
        rowGap={8}
        columnGap={{ base: 24, smDown: 16 }}
      >
        <Checkbox
          label={
            <Body as="span" color="secondary">
              Include transfers
            </Body>
          }
          checked={filters.isIncludeTransfers}
          onChange={filters.toggleIncludeTransfers}
          dataTestId={{ input: 'includeTransfersCheckbox' }}
        />
        <Checkbox
          label={
            <Body as="span" color="secondary">
              Historical stETH price
            </Body>
          }
          checked={filters.isHistoricalPrice}
          onChange={filters.toggleHistoricalPrice}
          dataTestId={{ input: 'historicalStEthCheckbox' }}
        />
      </Stack>
      <ToolbarActions>
        <Stack grow>
          <Select
            size="small"
            aria-label="Currency"
            options={CURRENCY_OPTIONS}
            value={filters.currency.id}
            onChange={filters.setCurrency}
            dataTestId={{ trigger: 'currencyPicker' }}
          />
        </Stack>
        <Button
          size="small"
          variant="outline"
          iconLeft={<IconCloudDownload />}
          loading={exportCsv.isPending}
          disabled={history.rows.length === 0}
          onClick={exportCsv.run}
          data-testid="exportBtn"
        >
          Export all to CSV
        </Button>
      </ToolbarActions>
    </>
  );
};

// The toolbar shows once an address has results, then stays for it: a filter
// change empties the rows while it loads, and an empty filter must be undoable
const useShowsToolbar = () => {
  const { address, history, filters, isMaintenance, isUnavailable } =
    useRewards();
  const [toolbarAddress, setToolbarAddress] = useState<string>();
  const hasResults = history.rows.length > 0 || filters.isIncludeTransfers;
  if (hasResults && address.address && toolbarAddress !== address.address) {
    setToolbarAddress(address.address);
  }
  const isServiceState =
    isMaintenance || isUnavailable || !!history.errorReason;
  return !isServiceState && (hasResults || toolbarAddress === address.address);
};

export const HistoryTable = () => {
  const { history, pagination, filters } = useRewards();
  const { rows } = history;
  const isMobile = useIsMobile();
  const showsToolbar = useShowsToolbar();

  return (
    <HistoryFrame
      data-pending={history.isPlaceholderData}
      data-headless={isMobile || rows.length === 0}
      aria-busy={history.isPlaceholderData}
    >
      <Table
        columns={
          isMobile
            ? getMobileColumns(filters.currency)
            : getColumns(filters.currency)
        }
        rows={rows}
        rowKey={rowKey}
        // the backend sorts by date only
        sort={{ key: 'date', direction: filters.dateSort }}
        onSortChange={({ direction }) => filters.setDateSort(direction)}
        minWidth={isMobile ? undefined : 760}
        toolbar={showsToolbar && <Toolbar />}
        emptyState={
          <HistoryState>
            <HistoryEmpty />
          </HistoryState>
        }
        footer={
          (rows.length > 0 || pagination.page > 0) && (
            <Pagination
              // 1-based here, 0-based in the context
              page={pagination.page + 1}
              pageCount={pagination.pageCount}
              onPageChange={(page) => pagination.setPage(page - 1)}
              pageSize={pagination.pageSize}
              pageSizeOptions={PAGE_SIZES}
              onPageSizeChange={pagination.setPageSize}
              dataTestId={{ root: 'pagination' }}
            />
          )
        }
        dataTestId={{ root: 'rewardsContent', toolbar: 'rewardsHeader' }}
      />
    </HistoryFrame>
  );
};
