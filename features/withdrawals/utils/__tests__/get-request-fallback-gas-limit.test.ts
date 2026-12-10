import { describe, expect, it } from 'vitest';

import { getRequestFallbackGasLimit } from '../get-request-fallback-gas-limit';

import type { TOKENS_TO_WITHDRAWLS } from '../../types/tokens-withdrawable';

// eth_estimateGas under the Amsterdam gas schedule on Sepolia, fresh holder
const MEASURED = {
  permit: {
    stETH: { 1: 1_037_466n, 2: 1_515_192n, 10: 5_337_061n, 20: 10_114_473n },
    wstETH: { 1: 1_081_999n, 2: 1_585_752n, 10: 5_615_786n, 20: 10_653_424n },
  },
  approved: {
    stETH: { 1: 889_955n, 2: 1_365_230n, 10: 5_167_476n, 20: 9_920_375n },
    wstETH: { 1: 959_979n, 2: 1_463_727n, 10: 5_493_754n, 20: 10_531_393n },
  },
} as const;

const cases = Object.entries(MEASURED).flatMap(([flow, byToken]) =>
  Object.entries(byToken).flatMap(([token, byCount]) =>
    Object.entries(byCount).map(([count, gas]) => ({
      isPermit: flow === 'permit',
      token: token as TOKENS_TO_WITHDRAWLS,
      requestCount: Number(count),
      measured: gas as bigint,
    })),
  ),
);

describe('getRequestFallbackGasLimit', () => {
  it.each(cases)(
    'covers measured gas with 10% headroom: $token, permit=$isPermit, $requestCount requests',
    ({ measured, ...args }) => {
      expect(getRequestFallbackGasLimit(args)).toBeGreaterThanOrEqual(
        (measured * 11n) / 10n,
      );
    },
  );

  it('charges the fixed cost once per transaction', () => {
    const args = { token: 'stETH', isPermit: true } as const;
    const one = getRequestFallbackGasLimit({ ...args, requestCount: 1 });
    const three = getRequestFallbackGasLimit({ ...args, requestCount: 3 });

    expect(three - one).toBe(1_100_000n);
  });

  it('treats a missing request count as one request', () => {
    const args = { token: 'wstETH', isPermit: false } as const;

    expect(getRequestFallbackGasLimit({ ...args, requestCount: 0 })).toBe(
      getRequestFallbackGasLimit({ ...args, requestCount: 1 }),
    );
  });
});
