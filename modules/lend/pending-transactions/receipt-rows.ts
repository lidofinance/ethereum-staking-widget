import { isAddressEqual, parseEventLogs } from 'viem';

import { LEND_CORE_ABI, LEND_VAULT_ABI } from '../abi';

import type { Address, Hash, Hex, Log, TransactionReceipt } from 'viem';
import type { LendTransactionJson } from '../indexer';

/** what a receipt is read by */
export type LendReceipt = Pick<TransactionReceipt, 'transactionHash' | 'logs'>;

export type LendReceiptMarket = {
  core: Address;
  vault: Address;
  marketId: Hex;
};

type RowBase = {
  blockTime: string;
  transactionHash: Hash;
  type: string;
  assets: string;
};

type CoreRow = RowBase & {
  source: 'core';
  caller: Address;
  onBehalf: Address;
  receiver: Address | null;
};

type VaultRow = RowBase & {
  source: 'vault';
  owner: Address;
  sender: Address;
  receiver: Address | null;
};

// a row with the place of its log in the receipt
type LoggedRow = { logIndex: number; row: CoreRow | VaultRow };

type RowOrigin = Pick<RowBase, 'blockTime' | 'transactionHash'>;

const readCoreRow = (
  log: Log,
  marketId: Hex,
  base: RowOrigin,
): CoreRow | undefined => {
  const [event] = parseEventLogs({ abi: LEND_CORE_ABI, logs: [log] });
  if (!event || event.args.id.toLowerCase() !== marketId.toLowerCase()) {
    return undefined;
  }
  return {
    ...base,
    source: 'core',
    type: event.eventName,
    assets: event.args.assets.toString(),
    caller: event.args.caller,
    onBehalf: event.args.onBehalf,
    receiver: 'receiver' in event.args ? event.args.receiver : null,
  };
};

const readVaultRow = (log: Log, base: RowOrigin): VaultRow | undefined => {
  const [event] = parseEventLogs({
    abi: LEND_VAULT_ABI,
    eventName: ['Deposit', 'Withdraw'],
    logs: [log],
  });
  if (!event) return undefined;
  return {
    ...base,
    source: 'vault',
    // the names the indexer gives the vault events
    type: event.eventName === 'Deposit' ? 'Supply' : 'Withdraw',
    assets: event.args.assets.toString(),
    owner: event.args.owner,
    sender: event.args.sender,
    receiver: 'receiver' in event.args ? event.args.receiver : null,
  };
};

// The vault books a deposit or a withdrawal in the core under its own
// address. The indexer lists the vault event and leaves that core row out;
// a deposit logs the vault event first, a withdrawal logs the core one first.
const isVaultOwnCoreRow = (
  { logIndex, row }: LoggedRow,
  vaultRows: LoggedRow[],
  vault: Address,
) => {
  if (row.source !== 'core') return false;
  if (row.type !== 'Supply' && row.type !== 'Withdraw') return false;
  if (!isAddressEqual(row.caller, vault)) return false;
  if (!isAddressEqual(row.onBehalf, vault)) return false;
  if (BigInt(row.assets) === 0n) return false;
  const { type, assets, receiver } = row;

  return vaultRows.some((vaultRow) => {
    if (vaultRow.row.type !== type || vaultRow.row.assets !== assets) {
      return false;
    }
    return type === 'Supply'
      ? vaultRow.logIndex < logIndex
      : vaultRow.logIndex > logIndex &&
          !!receiver &&
          isAddressEqual(receiver, vault);
  });
};

/**
 * The rows the indexer will list for a transaction of the market, newest
 * log first, in the form the indexer sends them.
 */
export const getLendReceiptRows = (
  receipt: LendReceipt,
  { core, vault, marketId }: LendReceiptMarket,
  blockTimeSeconds: number,
): LendTransactionJson[] => {
  const base: RowOrigin = {
    blockTime: String(blockTimeSeconds),
    transactionHash: receipt.transactionHash,
  };
  const rows = receipt.logs.flatMap((log, logIndex): LoggedRow[] => {
    const row = isAddressEqual(log.address, core)
      ? readCoreRow(log, marketId, base)
      : isAddressEqual(log.address, vault)
        ? readVaultRow(log, base)
        : undefined;
    return row ? [{ logIndex, row }] : [];
  });
  const vaultRows = rows.filter(({ row }) => row.source === 'vault');

  return rows
    .filter((loggedRow) => !isVaultOwnCoreRow(loggedRow, vaultRows, vault))
    .sort((a, b) => b.logIndex - a.logIndex)
    .map(({ row }) => row);
};
