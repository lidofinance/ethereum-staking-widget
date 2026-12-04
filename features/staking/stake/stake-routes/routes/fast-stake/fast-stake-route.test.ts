import { describe, expect, it } from 'vitest';

import { statusNotice } from '../../../../utils';

import { fastStakeRoute } from './fast-stake-route';

type Context = Parameters<NonNullable<typeof fastStakeRoute.getInfo>>[0];
type Pair = Parameters<NonNullable<typeof fastStakeRoute.getInfo>>[1];

const ETH = 10n ** 18n;
const pair = {} as Pair;
const context = (liquidityTargetEth?: bigint) =>
  ({ ethLiquidity: 2n * ETH, liquidityTargetEth }) as Context;

const isPoolRefilling = (amount: bigint | null, target?: bigint) =>
  fastStakeRoute.getInfo?.(context(target), pair, amount)?.isPoolRefilling;

describe('fastStakeRoute.getInfo', () => {
  it('flags an amount over the liquidity but within the target', () => {
    expect(isPoolRefilling(3n * ETH, 5n * ETH)).toBe(true);
    expect(isPoolRefilling(5n * ETH, 5n * ETH)).toBe(true);
  });

  it('does not flag what the pool covers now', () => {
    expect(isPoolRefilling(2n * ETH, 5n * ETH)).toBe(false);
  });

  it('does not flag what the pool never holds', () => {
    expect(isPoolRefilling(6n * ETH, 5n * ETH)).toBe(false);
  });

  it('does not flag without a target or an amount', () => {
    expect(isPoolRefilling(3n * ETH)).toBe(false);
    expect(isPoolRefilling(null, 5n * ETH)).toBe(false);
  });
});

describe('fastStakeRoute status', () => {
  type Deps = Parameters<
    NonNullable<typeof fastStakeRoute.getUnavailableReason>
  >[0];
  const deps = (unavailableReason: string | null = null) =>
    ({
      tokenIn: { token: 'eth', chainId: 10 },
      tokenOut: { token: 'wsteth', chainId: 10 },
      getL2StakeState: () => ({
        unavailableReason,
        liquidityTargetEth: 5n * ETH,
      }),
    }) as unknown as Deps;
  const liquidity = { wstethLiquidity: 2n * ETH, ethLiquidity: 2n * ETH };
  const notice = (amount: bigint | null) =>
    statusNotice(
      fastStakeRoute.getStatusChecks?.(liquidity, deps()) ?? [],
      amount,
    );

  it('is unavailable with the config reason, without a read', () => {
    expect(fastStakeRoute.getUnavailableReason?.(deps('off'))).toBe('off');
    expect(fastStakeRoute.getUnavailableReason?.(deps())).toBeNull();
  });

  it('says an amount over the pool exceeds it, by the target', () => {
    expect(notice(3n * ETH)).toBeTruthy();
    expect(notice(3n * ETH)).not.toBe(notice(6n * ETH));
  });

  it('says nothing for what the pool covers or without an amount', () => {
    expect(notice(2n * ETH)).toBeUndefined();
    expect(notice(null)).toBeUndefined();
  });
});
