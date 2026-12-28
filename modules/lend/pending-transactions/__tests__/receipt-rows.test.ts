import { encodeAbiParameters, encodeEventTopics, getAddress } from 'viem';

import { LEND_CORE_ABI, LEND_VAULT_ABI } from '../../abi';
import { getLendReceiptRows, type LendReceipt } from '../receipt-rows';

import type { Address, Hash, Hex } from 'viem';

type ReceiptLog = LendReceipt['logs'][number];

const CORE = getAddress('0x00000000000000000000000000000000000000c0');
const VAULT = getAddress('0x00000000000000000000000000000000000000a0');
const ADAPTER = getAddress('0x00000000000000000000000000000000000000ad');
const WALLET = getAddress('0x00000000000000000000000000000000000000e1');
const OTHER = getAddress('0x00000000000000000000000000000000000000e2');
const MARKET_ID: Hex = `0x${'11'.repeat(32)}`;
const OTHER_MARKET_ID: Hex = `0x${'22'.repeat(32)}`;
const TX_HASH: Hash = `0x${'ab'.repeat(32)}`;
const BLOCK_TIME = 1_800_000_000;
const MARKET = { core: CORE, vault: VAULT, marketId: MARKET_ID };

const uints = (...values: bigint[]) =>
  encodeAbiParameters(
    values.map(() => ({ type: 'uint256' })),
    values,
  );

const toLog = (address: Address, topics: Hex[], data: Hex) =>
  ({ address, topics, data }) as unknown as ReceiptLog;

const coreLog = (
  eventName: 'Supply' | 'Repay' | 'SupplyCollateral',
  {
    caller,
    onBehalf,
    assets,
    id = MARKET_ID,
    core = CORE,
  }: {
    caller: Address;
    onBehalf: Address;
    assets: bigint;
    id?: Hex;
    core?: Address;
  },
) =>
  toLog(
    core,
    encodeEventTopics({
      abi: LEND_CORE_ABI,
      eventName,
      args: { id, caller, onBehalf },
    }) as Hex[],
    eventName === 'SupplyCollateral' ? uints(assets) : uints(assets, 1n),
  );

const coreOutLog = (
  eventName: 'Withdraw' | 'Borrow' | 'WithdrawCollateral',
  {
    caller,
    onBehalf,
    receiver,
    assets,
  }: {
    caller: Address;
    onBehalf: Address;
    receiver: Address;
    assets: bigint;
  },
) =>
  toLog(
    CORE,
    encodeEventTopics({
      abi: LEND_CORE_ABI,
      eventName,
      args: { id: MARKET_ID, onBehalf, receiver },
    }) as Hex[],
    eventName === 'WithdrawCollateral'
      ? encodeAbiParameters(
          [{ type: 'address' }, { type: 'uint256' }],
          [caller, assets],
        )
      : encodeAbiParameters(
          [{ type: 'address' }, { type: 'uint256' }, { type: 'uint256' }],
          [caller, assets, 1n],
        ),
  );

const depositLog = (sender: Address, owner: Address, assets: bigint) =>
  toLog(
    VAULT,
    encodeEventTopics({
      abi: LEND_VAULT_ABI,
      eventName: 'Deposit',
      args: { sender, owner },
    }) as Hex[],
    uints(assets, 1n),
  );

const vaultWithdrawLog = (
  sender: Address,
  receiver: Address,
  owner: Address,
  assets: bigint,
) =>
  toLog(
    VAULT,
    encodeEventTopics({
      abi: LEND_VAULT_ABI,
      eventName: 'Withdraw',
      args: { sender, receiver, owner },
    }) as Hex[],
    uints(assets, 1n),
  );

const rowsOf = (logs: ReceiptLog[]) =>
  getLendReceiptRows({ transactionHash: TX_HASH, logs }, MARKET, BLOCK_TIME);

describe('getLendReceiptRows', () => {
  it('reads a borrow as the indexer sends it', () => {
    const rows = rowsOf([
      coreOutLog('Borrow', {
        caller: ADAPTER,
        onBehalf: WALLET,
        receiver: ADAPTER,
        assets: 5n,
      }),
    ]);

    expect(rows).toEqual([
      {
        source: 'core',
        type: 'Borrow',
        blockTime: String(BLOCK_TIME),
        transactionHash: TX_HASH,
        assets: '5',
        caller: ADAPTER,
        onBehalf: WALLET,
        receiver: ADAPTER,
      },
    ]);
  });

  it('lists a deposit once: the vault event without the core row of the vault', () => {
    const rows = rowsOf([
      depositLog(ADAPTER, WALLET, 7n),
      coreLog('Supply', { caller: VAULT, onBehalf: VAULT, assets: 7n }),
    ]);

    expect(rows).toEqual([
      {
        source: 'vault',
        type: 'Supply',
        blockTime: String(BLOCK_TIME),
        transactionHash: TX_HASH,
        assets: '7',
        owner: WALLET,
        sender: ADAPTER,
        receiver: null,
      },
    ]);
  });

  it('lists a withdrawal once: the core row of the vault comes first there', () => {
    const rows = rowsOf([
      coreOutLog('Withdraw', {
        caller: VAULT,
        onBehalf: VAULT,
        receiver: VAULT,
        assets: 3n,
      }),
      vaultWithdrawLog(WALLET, WALLET, WALLET, 3n),
    ]);

    expect(rows.map(({ source, type }) => [source, type])).toEqual([
      ['vault', 'Withdraw'],
    ]);
  });

  it('keeps the core row of the vault when the vault event follows a supply', () => {
    const rows = rowsOf([
      coreLog('Supply', { caller: VAULT, onBehalf: VAULT, assets: 7n }),
      depositLog(WALLET, WALLET, 7n),
    ]);

    expect(rows).toHaveLength(2);
  });

  it('keeps the core row of the vault when the amounts differ', () => {
    const rows = rowsOf([
      depositLog(WALLET, WALLET, 7n),
      coreLog('Supply', { caller: VAULT, onBehalf: VAULT, assets: 6n }),
    ]);

    expect(rows).toHaveLength(2);
  });

  it('keeps a core withdrawal of the vault sent to another receiver', () => {
    const rows = rowsOf([
      coreOutLog('Withdraw', {
        caller: VAULT,
        onBehalf: VAULT,
        receiver: OTHER,
        assets: 3n,
      }),
      vaultWithdrawLog(WALLET, WALLET, WALLET, 3n),
    ]);

    expect(rows).toHaveLength(2);
  });

  it('puts the newest log first', () => {
    const rows = rowsOf([
      coreLog('Repay', { caller: ADAPTER, onBehalf: WALLET, assets: 2n }),
      coreOutLog('WithdrawCollateral', {
        caller: ADAPTER,
        onBehalf: WALLET,
        receiver: ADAPTER,
        assets: 4n,
      }),
    ]);

    expect(rows.map(({ type }) => type)).toEqual([
      'WithdrawCollateral',
      'Repay',
    ]);
  });

  it('skips another market, another contract and logs it cannot read', () => {
    const rows = rowsOf([
      coreLog('SupplyCollateral', {
        caller: WALLET,
        onBehalf: WALLET,
        assets: 1n,
        id: OTHER_MARKET_ID,
      }),
      coreLog('SupplyCollateral', {
        caller: WALLET,
        onBehalf: WALLET,
        assets: 1n,
        core: OTHER,
      }),
      toLog(CORE, [`0x${'ff'.repeat(32)}`], '0x'),
      toLog(VAULT, [`0x${'ff'.repeat(32)}`], '0x'),
    ]);

    expect(rows).toEqual([]);
  });
});
