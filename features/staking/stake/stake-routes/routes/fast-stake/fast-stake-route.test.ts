import { describe, expect, it } from 'vitest';

import { TOKENS } from 'consts/tokens';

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
      tokenIn: { token: TOKENS.eth, chainId: 10 },
      tokenOut: { token: TOKENS.wsteth, chainId: 10 },
      getL2StakeState: () => ({
        unavailableReason,
        liquidityTargetEth: 5n * ETH,
      }),
    }) as unknown as Deps;

  it('is unavailable with the config reason, without a read', () => {
    expect(fastStakeRoute.getUnavailableReason?.(deps('off'))).toBe('off');
    expect(fastStakeRoute.getUnavailableReason?.(deps())).toBeNull();
  });
});

describe('fastStakeRoute schema: the pool', () => {
  type SchemaContext = Parameters<typeof fastStakeRoute.getSchema>[0];
  // only the pool can fail: plenty to spend, no gas to keep
  const context = {
    ethLiquidity: 2n * ETH,
    liquidityTargetEth: 5n * ETH,
    balance: 100n * ETH,
    etherBalance: 100n * ETH,
    gasCost: 0n,
    isSmartAccount: true,
  } as unknown as SchemaContext;
  const schemaPair = {
    tokenIn: { token: TOKENS.eth, chainId: 10 },
    tokenOut: { token: TOKENS.wsteth, chainId: 10 },
  };
  const issue = (amount: bigint) => {
    const result = fastStakeRoute
      .getSchema(context, schemaPair)
      .safeParse({ amount });
    return result.success ? undefined : result.error.issues[0]?.message;
  };

  it('says an amount over the pool exceeds it, by the target', () => {
    expect(issue(3n * ETH)).toBeTruthy();
    expect(issue(3n * ETH)).not.toBe(issue(6n * ETH));
  });

  it('passes what the pool covers', () => {
    expect(issue(2n * ETH)).toBeUndefined();
  });
});
