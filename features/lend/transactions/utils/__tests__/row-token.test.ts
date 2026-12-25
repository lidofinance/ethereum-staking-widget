import { getAddress } from 'viem';

import { getRowTokenForm, listBundledRepays } from '../row-token';

import type { Address, Hash } from 'viem';
import type { LendTransaction } from 'modules/lend';

const ADAPTER = getAddress('0x00000000000000000000000000000000000000ad');
const WALLET = getAddress('0x00000000000000000000000000000000000000e1');
const TX_HASH: Hash = `0x${'AB'.repeat(32)}`;
const TX_HASH_KEY = TX_HASH.toLowerCase();

const isAdapter = (address: Address | null | undefined) => address === ADAPTER;

const coreRow = (
  type: string,
  parties: { caller?: Address; receiver?: Address | null } = {},
): LendTransaction => ({
  source: 'core',
  type,
  blockTime: 1,
  assets: 1n,
  transactionHash: TX_HASH,
  caller: WALLET,
  onBehalf: WALLET,
  receiver: WALLET,
  ...parties,
});

const vaultRow = (
  sender: Address,
  type = 'Supply',
  receiver: Address | null = null,
): LendTransaction => ({
  source: 'vault',
  type,
  blockTime: 1,
  assets: 1n,
  transactionHash: TX_HASH,
  owner: WALLET,
  sender,
  receiver,
});

const formOf = (
  row: LendTransaction,
  repayForms = new Map<string, boolean>(),
) => getRowTokenForm({ row, isAdapter, repayForms });

describe('getRowTokenForm', () => {
  it('reads a deposit by its sender', () => {
    expect(formOf(vaultRow(ADAPTER))).toBe('unwrapped');
    expect(formOf(vaultRow(WALLET))).toBe('wrapped');
  });

  it('reads a withdrawal by its receiver, whoever sent it', () => {
    expect(formOf(vaultRow(ADAPTER, 'Withdraw', ADAPTER))).toBe('unwrapped');
    expect(formOf(vaultRow(ADAPTER, 'Withdraw', WALLET))).toBe('wrapped');
    expect(formOf(vaultRow(WALLET, 'Withdraw', WALLET))).toBe('wrapped');
  });

  it('reads a borrow and a collateral supply by the caller', () => {
    expect(formOf(coreRow('Borrow', { caller: ADAPTER }))).toBe('unwrapped');
    expect(formOf(coreRow('SupplyCollateral', { caller: ADAPTER }))).toBe(
      'unwrapped',
    );
    expect(formOf(coreRow('Borrow'))).toBe('wrapped');
  });

  it('reads a collateral withdrawal by the receiver', () => {
    expect(formOf(coreRow('WithdrawCollateral', { receiver: ADAPTER }))).toBe(
      'unwrapped',
    );
    // the adapter sends a bundle that gives the collateral token itself
    expect(formOf(coreRow('WithdrawCollateral', { caller: ADAPTER }))).toBe(
      'wrapped',
    );
  });

  it('reads a repay the borrower sent as the token of the market', () => {
    expect(formOf(coreRow('Repay'))).toBe('wrapped');
  });

  it('waits for the receipt of a bundled repay, then follows it', () => {
    const repay = coreRow('Repay', { caller: ADAPTER });

    expect(formOf(repay)).toBe('unread');
    expect(formOf(repay, new Map([[TX_HASH_KEY, true]]))).toBe('unwrapped');
    expect(formOf(repay, new Map([[TX_HASH_KEY, false]]))).toBe('wrapped');
  });

  it('reads every other row as the token of the market', () => {
    expect(formOf(coreRow('Liquidate', { caller: ADAPTER }))).toBe('wrapped');
  });
});

describe('listBundledRepays', () => {
  it('lists a repay sent by another address once for a transaction', () => {
    const repay = coreRow('Repay', { caller: ADAPTER });

    expect(listBundledRepays([repay, repay, coreRow('Repay')])).toEqual([
      { hash: TX_HASH_KEY, caller: ADAPTER },
    ]);
  });

  it('skips other rows and a repay without a hash', () => {
    expect(
      listBundledRepays([
        coreRow('Borrow', { caller: ADAPTER }),
        {
          ...coreRow('Repay', { caller: ADAPTER }),
          transactionHash: undefined,
        },
      ]),
    ).toEqual([]);
  });
});
