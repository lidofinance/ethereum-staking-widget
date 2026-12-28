import {
  encodeAbiParameters,
  encodeEventTopics,
  erc20Abi,
  getAddress,
} from 'viem';

import { LEND_CORE_ABI, LEND_VAULT_ABI } from '../../abi';
import {
  readLendFallbackExitAmounts,
  readLendRepaidAssets,
  readLendTokenReceived,
  readLendWithdrawnAssets,
  type LendReceiptLogs,
} from '../receipt-amounts';

import type { Address, Hex } from 'viem';

const CORE = getAddress('0x00000000000000000000000000000000000000c0');
const VAULT = getAddress('0x00000000000000000000000000000000000000a0');
const STETH = getAddress('0x00000000000000000000000000000000000000b0');
const ADAPTER = getAddress('0x00000000000000000000000000000000000000ad');
const WALLET = getAddress('0x00000000000000000000000000000000000000e1');
const OTHER = getAddress('0x00000000000000000000000000000000000000e2');
const MARKET_ID: Hex = `0x${'11'.repeat(32)}`;
const OTHER_MARKET_ID: Hex = `0x${'22'.repeat(32)}`;

const uints = (...values: bigint[]) =>
  encodeAbiParameters(
    values.map(() => ({ type: 'uint256' })),
    values,
  );

const toLogs = (...logs: { address: Address; topics: unknown; data: Hex }[]) =>
  logs as unknown as LendReceiptLogs;

const fallbackExitLog = (owner: Address, vault: Address = VAULT) => ({
  address: vault,
  topics: encodeEventTopics({
    abi: LEND_VAULT_ABI,
    eventName: 'FallbackExit',
    args: { caller: ADAPTER, owner, receiver: ADAPTER },
  }),
  // sharesBurned, sharesSettled, assetsWithdrawn, collateralSeized, debtCanceled
  data: uints(50n, 45n, 40n, 30n, 20n),
});

const withdrawLog = (
  owner: Address,
  assets: bigint,
  vault: Address = VAULT,
) => ({
  address: vault,
  topics: encodeEventTopics({
    abi: LEND_VAULT_ABI,
    eventName: 'Withdraw',
    args: { sender: ADAPTER, receiver: ADAPTER, owner },
  }),
  data: uints(assets, 1n),
});

const repayLog = (
  onBehalf: Address,
  assets: bigint,
  {
    id = MARKET_ID,
    core = CORE,
    caller = ADAPTER,
  }: { id?: Hex; core?: Address; caller?: Address } = {},
) => ({
  address: core,
  topics: encodeEventTopics({
    abi: LEND_CORE_ABI,
    eventName: 'Repay',
    args: { id, caller, onBehalf },
  }),
  data: uints(assets, 1n),
});

const transferLog = (
  token: Address,
  to: Address,
  value: bigint,
  from: Address = ADAPTER,
) => ({
  address: token,
  topics: encodeEventTopics({
    abi: erc20Abi,
    eventName: 'Transfer',
    args: { from, to },
  }),
  data: uints(value),
});

describe('readLendFallbackExitAmounts', () => {
  it('reads the exit of the owner', () => {
    const exit = readLendFallbackExitAmounts({
      logs: toLogs(fallbackExitLog(OTHER), fallbackExitLog(WALLET)),
      vault: VAULT,
      owner: WALLET,
    });

    expect(exit).toEqual({
      sharesBurned: 50n,
      assetsWithdrawn: 40n,
      collateralSeized: 30n,
      debtCanceled: 20n,
    });
  });

  it('reads nothing for another owner or another vault', () => {
    expect(
      readLendFallbackExitAmounts({
        logs: toLogs(fallbackExitLog(OTHER), fallbackExitLog(WALLET, OTHER)),
        vault: VAULT,
        owner: WALLET,
      }),
    ).toBeUndefined();
  });
});

describe('readLendWithdrawnAssets', () => {
  it('reads the withdrawal of the owner', () => {
    expect(
      readLendWithdrawnAssets({
        logs: toLogs(withdrawLog(OTHER, 5n), withdrawLog(WALLET, 7n)),
        vault: VAULT,
        owner: WALLET,
      }),
    ).toBe(7n);
  });

  it('reads nothing when the owner made a fallback exit', () => {
    expect(
      readLendWithdrawnAssets({
        logs: toLogs(withdrawLog(WALLET, 7n), fallbackExitLog(WALLET)),
        vault: VAULT,
        owner: WALLET,
      }),
    ).toBeUndefined();
  });

  it('reads nothing from another vault', () => {
    expect(
      readLendWithdrawnAssets({
        logs: toLogs(withdrawLog(WALLET, 7n, OTHER)),
        vault: VAULT,
        owner: WALLET,
      }),
    ).toBeUndefined();
  });
});

describe('readLendRepaidAssets', () => {
  it('reads the repay of the borrower in the market', () => {
    expect(
      readLendRepaidAssets({
        logs: toLogs(
          repayLog(WALLET, 1n, { id: OTHER_MARKET_ID }),
          repayLog(OTHER, 2n),
          repayLog(WALLET, 3n, { core: OTHER }),
          repayLog(WALLET, 4n),
        ),
        core: CORE,
        marketId: MARKET_ID,
        onBehalf: WALLET,
        callers: [WALLET, ADAPTER],
      }),
    ).toBe(4n);
  });

  it('skips a repay another address made for the borrower', () => {
    expect(
      readLendRepaidAssets({
        logs: toLogs(
          repayLog(WALLET, 1n, { caller: OTHER }),
          repayLog(WALLET, 4n, { caller: WALLET }),
        ),
        core: CORE,
        marketId: MARKET_ID,
        onBehalf: WALLET,
        callers: [WALLET, ADAPTER],
      }),
    ).toBe(4n);
  });

  it('reads nothing without a repay of the borrower', () => {
    expect(
      readLendRepaidAssets({
        logs: toLogs(repayLog(OTHER, 2n)),
        core: CORE,
        marketId: MARKET_ID,
        onBehalf: WALLET,
        callers: [WALLET, ADAPTER],
      }),
    ).toBeUndefined();
  });
});

describe('readLendTokenReceived', () => {
  it('reads the transfer of the token from the sender to the receiver', () => {
    expect(
      readLendTokenReceived({
        logs: toLogs(
          transferLog(STETH, ADAPTER, 9n),
          transferLog(OTHER, WALLET, 8n),
          transferLog(STETH, WALLET, 1n, OTHER),
          transferLog(STETH, WALLET, 6n),
        ),
        token: STETH,
        sender: ADAPTER,
        receiver: WALLET,
      }),
    ).toBe(6n);
  });

  it('reads nothing without a transfer to the receiver', () => {
    expect(
      readLendTokenReceived({
        logs: toLogs(transferLog(STETH, ADAPTER, 9n)),
        token: STETH,
        sender: ADAPTER,
        receiver: WALLET,
      }),
    ).toBeUndefined();
  });
});
