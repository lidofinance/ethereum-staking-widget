import { resolveWrapRoute } from './registry';

const MAINNET = 1;
// L2 with bridged stETH
const OPTIMISM = 10;
// L2 with wstETH only
const ARBITRUM = 42161;
// L1 testnet the SDK has no referral staker on
const HOLESKY = 17000;

const routeOf = (token: string, chainId: number) =>
  resolveWrapRoute({ tokenIn: { token, chainId } })?.id ?? null;

describe('resolveWrapRoute', () => {
  it('L1: stETH wraps into wstETH, ETH and WETH stake into it', () => {
    expect(routeOf('steth', MAINNET)).toBe('l1-wrap-steth');
    expect(routeOf('eth', MAINNET)).toBe('l1-wrap-eth');
    expect(routeOf('weth', MAINNET)).toBe('l1-wrap-eth');
  });

  it('L1 without the referral staker: no ETH or WETH wrap', () => {
    expect(routeOf('eth', HOLESKY)).toBeNull();
    expect(routeOf('steth', HOLESKY)).toBe('l1-wrap-steth');
  });

  it('L1: wstETH unwraps into stETH', () => {
    expect(routeOf('wsteth', MAINNET)).toBe('l1-unwrap');
  });

  it('L2: stETH and wstETH convert both ways, ETH and WETH do not', () => {
    expect(routeOf('steth', OPTIMISM)).toBe('l2-wrap');
    expect(routeOf('wsteth', OPTIMISM)).toBe('l2-unwrap');
    expect(routeOf('eth', OPTIMISM)).toBeNull();
    expect(routeOf('weth', OPTIMISM)).toBeNull();
  });

  it('no route on an L2 without bridged stETH', () => {
    expect(routeOf('wsteth', ARBITRUM)).toBeNull();
  });
});
