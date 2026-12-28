import { describe, expect, it } from 'vitest';
import { LidoSDKCore } from '@lidofinance/lido-ethereum-sdk/core';
import { LidoSDKShares } from '@lidofinance/lido-ethereum-sdk/shares';

import { stethByWsteth, wstethBySteth, type ShareTotals } from './share-rate';

// the SDK's off-chain replicas of StETH's share math, fed the totals: no
// RPC is reached, the url is never called
const sdkShares = new LidoSDKShares({
  core: new LidoSDKCore({
    chainId: 1,
    rpcUrls: ['http://127.0.0.1:1'],
    logMode: 'none',
  }),
});

const TOTALS: ShareTotals[] = [
  // a mainnet-like rate: ~1.2 stETH per share
  {
    totalShares: 7_700_000_123_456_789_012_345_678n,
    totalEther: 9_400_000_987_654_321_098_765_432n,
  },
  // 1:1, and odd totals that round on every amount
  { totalShares: 10n ** 24n, totalEther: 10n ** 24n },
  { totalShares: 3n, totalEther: 7n },
];

const AMOUNTS = [0n, 1n, 2n, 999n, 10n ** 17n, 10n ** 18n + 1n, 10n ** 23n];

describe('share math', () => {
  it.each(TOTALS)(
    'matches the SDK replicas, rounding included (%o)',
    async (totals) => {
      for (const amount of AMOUNTS) {
        expect(wstethBySteth(totals, amount)).toBe(
          await sdkShares.getSharesByPooledEth(amount, totals),
        );
        expect(stethByWsteth(totals, amount)).toBe(
          await sdkShares.getPooledEthByShares(amount, totals),
        );
      }
    },
  );

  it('rounds down both ways', () => {
    const totals = { totalShares: 3n, totalEther: 7n };
    expect(wstethBySteth(totals, 10n)).toBe(4n); // 30 / 7
    expect(stethByWsteth(totals, 10n)).toBe(23n); // 70 / 3
  });
});
