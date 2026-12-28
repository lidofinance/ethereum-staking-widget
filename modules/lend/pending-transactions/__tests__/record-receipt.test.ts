import { encodeAbiParameters, encodeEventTopics, getAddress } from 'viem';

import { LEND_CORE_ABI } from '../../abi';

import type { Hash, Hex, PublicClient, TransactionReceipt } from 'viem';

const CORE = getAddress('0x00000000000000000000000000000000000000c0');
const VAULT = getAddress('0x00000000000000000000000000000000000000a0');
const WALLET = getAddress('0x00000000000000000000000000000000000000e1');
const MARKET_ID: Hex = `0x${'11'.repeat(32)}`;
const TX_HASH: Hash = `0x${'ab'.repeat(32)}`;
const CHAIN_ID = 1;
const BLOCK_TIME = 1_800_000_000n;

const state = vi.hoisted(() => ({
  deployment: undefined as object | undefined,
  save: vi.fn(),
}));

vi.mock('../../active-deployment', () => ({
  getActiveLendDeployment: () => state.deployment,
}));
vi.mock('../storage', () => ({ savePendingRecord: state.save }));

import { recordLendTransaction } from '../record-receipt';

const supplyCollateralLog = {
  address: CORE,
  topics: encodeEventTopics({
    abi: LEND_CORE_ABI,
    eventName: 'SupplyCollateral',
    args: { id: MARKET_ID, caller: WALLET, onBehalf: WALLET },
  }),
  data: encodeAbiParameters([{ type: 'uint256' }], [9n]),
};

const receiptOf = (overrides: object = {}) =>
  ({
    transactionHash: TX_HASH,
    blockNumber: 7n,
    status: 'success',
    logs: [supplyCollateralLog],
    ...overrides,
  }) as unknown as TransactionReceipt;

const clientOf = (overrides: object = {}) =>
  ({
    getBlock: async () => ({ timestamp: BLOCK_TIME }),
    waitForTransactionReceipt: async () => receiptOf(),
    ...overrides,
  }) as unknown as PublicClient;

const record = (args: object = {}) =>
  recordLendTransaction({
    publicClient: clientOf(),
    chainId: CHAIN_ID,
    account: WALLET,
    txHash: TX_HASH,
    receipt: receiptOf(),
    ...args,
  });

beforeEach(() => {
  state.deployment = {
    chainId: CHAIN_ID,
    core: CORE,
    markets: [{ marketId: MARKET_ID, vault: VAULT }],
  };
  state.save.mockClear();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

describe('recordLendTransaction', () => {
  it('keeps the rows of the market with the time of the block', async () => {
    await record();

    expect(state.save).toHaveBeenCalledTimes(1);
    expect(state.save).toHaveBeenCalledWith(
      expect.objectContaining({
        chainId: CHAIN_ID,
        core: CORE,
        marketId: MARKET_ID,
        account: WALLET,
        hash: TX_HASH,
        rows: [
          expect.objectContaining({
            type: 'SupplyCollateral',
            assets: '9',
            blockTime: String(BLOCK_TIME),
          }),
        ],
      }),
    );
  });

  it('reads the receipt by the hash when none was reported', async () => {
    await record({ receipt: undefined });

    expect(state.save).toHaveBeenCalledTimes(1);
  });

  it('keeps nothing of a reverted transaction', async () => {
    await record({ receipt: receiptOf({ status: 'reverted' }) });

    expect(state.save).not.toHaveBeenCalled();
  });

  it('keeps nothing of a transaction without rows of a market', async () => {
    await record({ receipt: receiptOf({ logs: [] }) });

    expect(state.save).not.toHaveBeenCalled();
  });

  it('keeps nothing on a chain without the active deployment', async () => {
    await record({ chainId: 5 });

    expect(state.save).not.toHaveBeenCalled();
  });

  it('falls back to the current time when the block cannot be read', async () => {
    const publicClient = clientOf({
      getBlock: async () => {
        throw new Error('no block');
      },
    });

    await record({ publicClient });

    const [{ rows }] = state.save.mock.calls[0];
    const nowSeconds = Math.floor(Date.now() / 1000);
    expect(Number(rows[0].blockTime)).toBeGreaterThanOrEqual(nowSeconds - 5);
  });

  it('never rejects when the receipt cannot be read', async () => {
    const publicClient = clientOf({
      waitForTransactionReceipt: async () => {
        throw new Error('timeout');
      },
    });

    await expect(
      record({ publicClient, receipt: undefined }),
    ).resolves.toBeUndefined();
    expect(state.save).not.toHaveBeenCalled();
  });
});
