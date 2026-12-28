import { QuoteMismatchError } from 'modules/web3';

import { DEPOSIT_QUEUE_ABI, SYNC_DEPOSIT_QUEUE_ABI } from '../abi';
import type {
  AsyncDepositQueueWritableContract,
  CollectorContract,
  DepositQueueContract,
  SyncDepositQueueWritableContract,
} from '../types/contracts';
import { getDepositRoute } from './deposit-route';
import {
  applySyncDepositPenalty,
  readDepositQuote,
  verifyDepositQuote,
  verifyShownQuote,
  type VaultQuote,
} from './quote';

describe('verifyShownQuote', () => {
  const AMOUNT = 10n ** 18n;
  const SHOWN: VaultQuote = { amountIn: AMOUNT, amountOut: 9n * 10n ** 17n };
  const fresh = (amountOut: bigint) => async (): Promise<VaultQuote> => ({
    amountIn: AMOUNT,
    amountOut,
  });

  it('stops a fresh quote worse by one unit for the shown amount', async () => {
    await expect(
      verifyShownQuote({
        shownQuote: SHOWN,
        amountIn: AMOUNT,
        refreshQuote: fresh(SHOWN.amountOut - 1n),
      }),
    ).rejects.toMatchObject({ name: 'QuoteMismatchError' });
  });

  it('passes an equal or better fresh quote', async () => {
    for (const amountOut of [SHOWN.amountOut, SHOWN.amountOut + 1n]) {
      await expect(
        verifyShownQuote({
          shownQuote: SHOWN,
          amountIn: AMOUNT,
          refreshQuote: fresh(amountOut),
        }),
      ).resolves.toBeUndefined();
    }
  });

  it('passes without reading when no quote or another amount was shown', async () => {
    const refreshQuote = vi.fn(fresh(1n));
    await verifyShownQuote({
      shownQuote: undefined,
      amountIn: AMOUNT,
      refreshQuote,
    });
    await verifyShownQuote({
      shownQuote: SHOWN,
      amountIn: AMOUNT + 1n,
      refreshQuote,
    });
    expect(refreshQuote).not.toHaveBeenCalled();
  });
});

describe('getDepositRoute', () => {
  const syncQueue = {
    address: '0x01',
  } as unknown as SyncDepositQueueWritableContract;
  const asyncQueue = {
    address: '0x02',
  } as unknown as AsyncDepositQueueWritableContract;

  it('takes the sync queue whenever the token has one', () => {
    expect(getDepositRoute({ syncQueue, asyncQueue })).toEqual({
      depositQueue: syncQueue,
      isSyncQueue: true,
    });
  });

  it('takes the async queue for a token without a sync queue', () => {
    expect(getDepositRoute({ asyncQueue })).toEqual({
      depositQueue: asyncQueue,
      isSyncQueue: false,
    });
  });

  it('refuses a token with neither queue', () => {
    expect(() => getDepositRoute({})).toThrow();
  });
});

describe('applySyncDepositPenalty', () => {
  it('leaves the amount whole without a penalty', () => {
    expect(applySyncDepositPenalty(10n ** 18n, 0n)).toBe(10n ** 18n);
  });

  it('takes the penalty share of the amount', () => {
    expect(applySyncDepositPenalty(10n ** 18n, 1_000n)).toBe(999n * 10n ** 15n);
    // the queue caps the penalty at 50%
    expect(applySyncDepositPenalty(10n ** 18n, 500_000n)).toBe(5n * 10n ** 17n);
  });

  // SyncDepositQueue.deposit: shares = assets * (priceD18 * (1e6 - penaltyD6) / 1e6) / 1e18;
  // the Collector for the penalised amount: (assets * (1e6 - penaltyD6) / 1e6) * priceD18 / 1e18
  it.each([
    [10n ** 18n, 979_123_456_789_012_345n, 1_000n],
    [123_456_789_012_345_678n, 1_023_456_789_000_000_001n, 250_000n],
    [7n * 10n ** 6n, 999_999_999_999_999_999n, 500_000n],
  ])(
    'matches the sync queue mint within rounding (%s at %s, penalty %s)',
    (assets, priceD18, penaltyD6) => {
      const minted =
        (assets * ((priceD18 * (1_000_000n - penaltyD6)) / 1_000_000n)) /
        10n ** 18n;
      const quoted =
        (applySyncDepositPenalty(assets, penaltyD6) * priceD18) / 10n ** 18n;
      const diff = minted > quoted ? minted - quoted : quoted - minted;
      expect(diff <= 2n).toBe(true);
    },
  );
});

describe('readDepositQuote', () => {
  const ACCOUNT = '0x0000000000000000000000000000000000000001';
  const collectorQuoting = () =>
    ({
      read: {
        getDepositParams: vi.fn(
          async ([, amount]: readonly [unknown, bigint]) => ({
            shares: amount * 2n,
          }),
        ),
      },
    }) as unknown as CollectorContract & {
      read: { getDepositParams: ReturnType<typeof vi.fn> };
    };

  it('quotes the sync queue for the amount its current penalty leaves', async () => {
    const collector = collectorQuoting();
    const depositQueue = {
      address: '0x01',
      abi: SYNC_DEPOSIT_QUEUE_ABI,
      read: { syncDepositParams: vi.fn(async () => [100_000n, 3600] as const) },
    } as unknown as DepositQueueContract;

    await expect(
      readDepositQuote({
        collector,
        depositQueue,
        amount: 1_000n,
        account: ACCOUNT,
      }),
    ).resolves.toEqual({ amountIn: 1_000n, amountOut: 1_800n });
    expect(collector.read.getDepositParams.mock.calls[0][0][1]).toBe(900n);
  });

  it('quotes the async queue for the full amount, with no penalty read', async () => {
    const collector = collectorQuoting();
    const depositQueue = {
      address: '0x02',
      abi: DEPOSIT_QUEUE_ABI,
    } as unknown as DepositQueueContract;

    await expect(
      readDepositQuote({
        collector,
        depositQueue,
        amount: 1_000n,
        account: ACCOUNT,
      }),
    ).resolves.toEqual({ amountIn: 1_000n, amountOut: 2_000n });
  });
});

describe('verifyDepositQuote', () => {
  const AMOUNT = 10n ** 18n;
  const queue = (penaltyD6: bigint) =>
    ({
      address: '0x00000000000000000000000000000000000000c1',
      abi: [{ type: 'function', name: 'syncDepositParams' }],
      read: { syncDepositParams: async () => [penaltyD6, 0] },
    }) as unknown as DepositQueueContract;
  // one share for one asset
  const collector = {
    read: {
      getDepositParams: async ([, assets]: [string, bigint]) => ({
        shares: assets,
      }),
    },
  } as unknown as CollectorContract;
  const verify = (shownQuote: VaultQuote | undefined, penaltyD6: bigint) =>
    verifyDepositQuote({
      shownQuote,
      amountIn: AMOUNT,
      collector,
      depositQueue: queue(penaltyD6),
      account: '0x00000000000000000000000000000000000000aa',
    });
  const OTHER_AMOUNT = { amountIn: AMOUNT + 1n, amountOut: AMOUNT + 1n };

  it('holds the deposit to the quote displayed for its amount', async () => {
    const shown = { amountIn: AMOUNT, amountOut: AMOUNT };
    await expect(verify(shown, 0n)).resolves.toBeUndefined();
    await expect(verify(shown, 1_000n)).rejects.toThrow(QuoteMismatchError);
  });

  it.each([
    ['no quote', undefined],
    ['a quote for another amount', OTHER_AMOUNT],
  ])('stops at any penalty with %s displayed', async (_name, shown) => {
    await expect(verify(shown, 0n)).resolves.toBeUndefined();
    await expect(verify(shown, 1n)).rejects.toThrow(QuoteMismatchError);
  });
});
