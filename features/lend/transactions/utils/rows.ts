import { LOCALE } from 'config/groups/locale';

import type { Address } from 'viem';
import type { LendTransaction } from 'modules/lend';

// the indexer action names and how the table names them, in the order of the filter
export const LEND_TRANSACTION_TYPE_LABELS: Record<string, string> = {
  Withdraw: 'Withdraw',
  WithdrawCollateral: 'Withdraw collateral',
  SupplyCollateral: 'Supply collateral',
  Supply: 'Lend',
  Borrow: 'Borrow',
  Repay: 'Repay',
  Liquidate: 'Liquidate',
};

// the types the filter offers; a liquidation is rare and has no entry
export const LEND_FILTER_TYPES = [
  'Withdraw',
  'WithdrawCollateral',
  'SupplyCollateral',
  'Supply',
  'Borrow',
  'Repay',
];

const COLLATERAL_TYPES = ['SupplyCollateral', 'WithdrawCollateral'];

/** an action the table has no name for shows as the indexer names it */
export const getTransactionTypeLabel = (type: string) =>
  Object.hasOwn(LEND_TRANSACTION_TYPE_LABELS, type)
    ? LEND_TRANSACTION_TYPE_LABELS[type]
    : type;

/** the row moves the collateral token; every other row moves the loan token */
export const isCollateralTransaction = (type: string) =>
  COLLATERAL_TYPES.includes(type);

/** the wallet a row belongs to; a bundled call has an adapter as the caller */
export const getTransactionAccount = (
  transaction: LendTransaction,
): Address | null =>
  transaction.source === 'vault'
    ? transaction.owner
    : (transaction.onBehalf ?? transaction.caller ?? transaction.receiver);

const MS_PER_SECOND = 1000;

/** the block time in the local time zone, with minutes */
export const formatTransactionTime = (blockTime: number) =>
  new Date(blockTime * MS_PER_SECOND).toLocaleString(LOCALE, {
    dateStyle: 'medium',
    timeStyle: 'short',
    hour12: false,
  });

/** at least one page, so an empty list still has a page to show */
export const getPageCount = (total: number, pageSize: number) =>
  Math.max(1, Math.ceil(total / pageSize));
