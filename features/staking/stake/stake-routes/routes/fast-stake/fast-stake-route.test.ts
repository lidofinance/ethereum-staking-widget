import { describe, expect, it } from 'vitest';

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
