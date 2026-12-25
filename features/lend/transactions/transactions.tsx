import { useState } from 'react';
import {
  Address as AddressLabel,
  H2,
  IconArrowNarrowUpRight,
  Pagination,
  Spinner,
  Stack,
  Table,
  TextLink,
  TokenIcon,
  type TableColumn,
} from '@lidofinance/lido-app-ui';

import { TreasuryIcon } from 'assets/lend';
import {
  collateralValueInLoan,
  useLendTransactions,
  type LendMarketSnapshot,
  type LendTransaction,
} from 'modules/lend';
import { useDappStatus } from 'modules/web3';
import { FormatToken } from 'shared/formatters';
import { getEtherscanTxLink } from 'utils/etherscan';

import { LoanUsd } from '../components/loan-usd';
import { LEND_MARKET_CONTENT } from '../consts';
import { LEND_DATA_UNAVAILABLE } from '../utils/format';
import {
  TransactionsFilter,
  type TransactionsFilterOption,
} from './transactions-filter';
import {
  ACCOUNT_FILTER,
  LEND_TRANSACTIONS_SECTION_ID,
} from './use-transactions-filter';
import {
  LEND_FILTER_TYPES,
  formatTransactionTime,
  getPageCount,
  getTransactionAccount,
  getTransactionTypeLabel,
  isCollateralTransaction,
} from './utils/rows';

import lendStyles from '../lend.module.css';
import styles from './transactions.module.css';

import type { LendMarketId } from '../routing/pages';

const PAGE_SIZES = [10, 25, 50, 100];
const TOKEN_ICON_SIZE = 16;
const ADDRESS_SYMBOLS = 4;
// narrower than this the table scrolls sideways
const TABLE_MIN_WIDTH = 720;

const TYPE_FILTER_OPTIONS: TransactionsFilterOption[] = LEND_FILTER_TYPES.map(
  (type) => ({ value: type, label: getTransactionTypeLabel(type) }),
);
const ACCOUNT_FILTER_OPTION: TransactionsFilterOption = {
  value: ACCOUNT_FILTER,
  label: 'My transactions',
};

// one indexer row with its place on the page: a call can log equal rows
type TransactionRow = LendTransaction & { rowIndex: number };

type TransactionsProps = {
  marketId: LendMarketId;
  snapshot: LendMarketSnapshot;
  /** the selected filter values, see `useTransactionsFilter` */
  filter: string[];
  onFilterChange: (filter: string[]) => void;
};

/** the market's transactions, newest first, by pages the indexer cuts */
export const Transactions = ({
  marketId,
  snapshot,
  filter,
  onFilterChange,
}: TransactionsProps) => {
  const { address } = useDappStatus();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);

  const isAccountOnly = !!address && filter.includes(ACCOUNT_FILTER);
  const types = filter.filter((value) => value !== ACCOUNT_FILTER);
  // A filter that was set, even to the same values, or another account is
  // another list: it starts from its first page.
  const listAccount = isAccountOnly ? address : undefined;
  const [pagedList, setPagedList] = useState({ filter, listAccount });
  if (pagedList.filter !== filter || pagedList.listAccount !== listAccount) {
    setPagedList({ filter, listAccount });
    setPage(1);
  }
  const {
    data: transactions,
    isError,
    isPlaceholderData,
  } = useLendTransactions(marketId, { types, page, pageSize, isAccountOnly });

  const { loanSymbol } = LEND_MARKET_CONTENT[marketId];
  const { loanDecimals, collateralDecimals } = snapshot.market;
  const isEthMarket = marketId === 'eth';
  const pageCount = getPageCount(transactions?.pagination.total ?? 0, pageSize);
  // a list that became shorter than the page starts over
  if (transactions && !isPlaceholderData && page > pageCount) setPage(1);

  const changePageSize = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  const renderAmount = ({ type, assets }: TransactionRow) => {
    const isCollateral = isCollateralTransaction(type);
    const collateralIcon = isEthMarket ? (
      <TokenIcon
        token="wstETH"
        width={TOKEN_ICON_SIZE}
        height={TOKEN_ICON_SIZE}
      />
    ) : (
      <TreasuryIcon width={TOKEN_ICON_SIZE} height={TOKEN_ICON_SIZE} />
    );
    // a collateral amount is priced through the oracle of the market
    const loanAmount =
      assets === null || !isCollateral
        ? (assets ?? undefined)
        : snapshot.price === undefined
          ? undefined
          : collateralValueInLoan(assets, snapshot.price);

    return (
      <Stack as="span" direction="row" inline align="center" gap={8}>
        {isCollateral ? (
          collateralIcon
        ) : (
          <TokenIcon
            token={loanSymbol}
            width={TOKEN_ICON_SIZE}
            height={TOKEN_ICON_SIZE}
          />
        )}
        <FormatToken
          fallback={LEND_DATA_UNAVAILABLE}
          amount={assets}
          decimals={isCollateral ? collateralDecimals : loanDecimals}
        />
        <span className={styles.usd}>
          <LoanUsd marketId={marketId} amount={loanAmount} isShortened />
        </span>
      </Stack>
    );
  };

  const renderAccount = (transaction: TransactionRow) => {
    const account = getTransactionAccount(transaction);
    const { transactionHash } = transaction;

    return (
      <Stack as="span" direction="row" inline align="center" gap={8}>
        {account ? (
          <AddressLabel
            address={account}
            symbols={ADDRESS_SYMBOLS}
            identicon={TOKEN_ICON_SIZE}
          />
        ) : (
          LEND_DATA_UNAVAILABLE
        )}
        {transactionHash && (
          <TextLink
            href={getEtherscanTxLink(snapshot.chainId, transactionHash)}
            variant="secondary"
            aria-label="View transaction on explorer"
            icon={<IconArrowNarrowUpRight />}
          />
        )}
      </Stack>
    );
  };

  const columns: TableColumn<TransactionRow>[] = [
    {
      key: 'date',
      header: 'Date',
      render: ({ blockTime }) => formatTransactionTime(blockTime),
    },
    {
      key: 'type',
      header: 'Type',
      render: ({ type }) => getTransactionTypeLabel(type),
    },
    { key: 'amount', header: 'Amount', render: renderAmount },
    { key: 'user', header: 'User', render: renderAccount },
  ];

  const rows: TransactionRow[] = (transactions?.items ?? []).map(
    (transaction, rowIndex) => ({ ...transaction, rowIndex }),
  );

  const getEmptyState = () => {
    if (isError) return <span role="alert">Couldn’t load transactions</span>;
    if (!transactions) return <Spinner aria-label="Loading transactions" />;
    return filter.length > 0
      ? 'No transactions match this filter'
      : 'No transactions yet';
  };

  return (
    <Stack
      as="section"
      gap={16}
      className={styles.section}
      id={LEND_TRANSACTIONS_SECTION_ID}
      data-testid="lend-transactions"
    >
      <div className={styles.header}>
        <H2 className={lendStyles.sectionTitle}>All transactions</H2>
        <TransactionsFilter
          options={
            address
              ? [ACCOUNT_FILTER_OPTION, ...TYPE_FILTER_OPTIONS]
              : TYPE_FILTER_OPTIONS
          }
          selected={filter}
          onChange={onFilterChange}
        />
      </div>
      <Table
        className={styles.table}
        aria-busy={isPlaceholderData}
        columns={columns}
        rows={rows}
        rowKey={({ transactionHash, type, rowIndex }) =>
          `${transactionHash ?? ''}:${type}:${rowIndex}`
        }
        minWidth={rows.length > 0 ? TABLE_MIN_WIDTH : undefined}
        emptyState={<div className={styles.empty}>{getEmptyState()}</div>}
        footer={
          (rows.length > 0 || page > 1) && (
            <Pagination
              page={page}
              // a page that failed to load still leads back
              pageCount={transactions ? pageCount : page}
              onPageChange={setPage}
              pageSize={pageSize}
              pageSizeOptions={PAGE_SIZES}
              onPageSizeChange={changePageSize}
              dataTestId={{ root: 'lend-transactions-pagination' }}
            />
          )
        }
      />
    </Stack>
  );
};
