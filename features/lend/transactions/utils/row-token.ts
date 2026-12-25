import { isAddressEqual } from 'viem';

import type { Address, Hash } from 'viem';
import type { LendTransaction } from 'modules/lend';

/**
 * The form of the token a row moved: the one the market holds, the one the
 * bundler wraps or unwraps for the account (ETH, stETH), or not known until
 * the receipt of the transaction is read.
 */
export type RowTokenForm = 'wrapped' | 'unwrapped' | 'unread';

/** a repay sent by another address than the borrower: a bundle or a third party */
export type BundledRepay = { hash: Hash; caller: Address };

/** whether a bundled repay was sent in ETH, by its lowercase hash; absent until read */
export type BundledRepayForms = ReadonlyMap<string, boolean>;

const getBundledRepayCaller = (row: LendTransaction): Address | undefined =>
  row.source === 'core' &&
  row.type === 'Repay' &&
  row.caller &&
  row.onBehalf &&
  !isAddressEqual(row.caller, row.onBehalf)
    ? row.caller
    : undefined;

/** the bundled repays of the rows, one for a transaction */
export const listBundledRepays = (
  rows: readonly LendTransaction[],
): BundledRepay[] => {
  const callerByHash = new Map<Hash, Address>();
  for (const row of rows) {
    const caller = getBundledRepayCaller(row);
    if (caller && row.transactionHash) {
      callerByHash.set(row.transactionHash.toLowerCase() as Hash, caller);
    }
  }
  return [...callerByHash].map(([hash, caller]) => ({ hash, caller }));
};

type RowTokenFormArgs = {
  row: LendTransaction;
  /** true for an adapter of the bundler: only it wraps and unwraps */
  isAdapter: (address: Address | null | undefined) => boolean;
  repayForms: BundledRepayForms;
};

/**
 * A row the adapter sent or received moved the unwrapped token. A bundled
 * repay does not say it by its fields: only its receipt does.
 */
export const getRowTokenForm = ({
  row,
  isAdapter,
  repayForms,
}: RowTokenFormArgs): RowTokenForm => {
  const isUnwrapped = () => {
    if (row.source === 'vault') {
      // The adapter sends every bundled withdrawal: only the one it also
      // receives is unwrapped. A deposit it sends was wrapped by it.
      return row.type === 'Withdraw'
        ? isAdapter(row.receiver)
        : isAdapter(row.sender);
    }
    if (row.type === 'Borrow' || row.type === 'SupplyCollateral') {
      return isAdapter(row.caller);
    }
    return row.type === 'WithdrawCollateral' && isAdapter(row.receiver);
  };
  if (getBundledRepayCaller(row) && row.transactionHash) {
    const isPaidInEth = repayForms.get(row.transactionHash.toLowerCase());
    if (isPaidInEth === undefined) return 'unread';
    return isPaidInEth ? 'unwrapped' : 'wrapped';
  }
  return isUnwrapped() ? 'unwrapped' : 'wrapped';
};
