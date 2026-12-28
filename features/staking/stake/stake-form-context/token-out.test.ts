import { getTokenOutList, routableTokenOut } from './token-out';
import type { StakeTokenOutValue } from './types';

const steth = (chainId: number): StakeTokenOutValue => ({
  token: 'steth',
  chainId,
});
const wsteth = (chainId: number): StakeTokenOutValue => ({
  token: 'wsteth',
  chainId,
});

const available = [steth(1), wsteth(1), wsteth(10)];

describe('getTokenOutList', () => {
  it('keeps the tokens on the tokenIn chain, stETH first', () => {
    expect(
      getTokenOutList({ token: 'eth', chainId: 1 }, [wsteth(1), steth(1)]),
    ).toEqual([steth(1), wsteth(1)]);
  });

  it('only wstETH on a fast stake L2', () => {
    expect(getTokenOutList({ token: 'weth', chainId: 10 }, available)).toEqual([
      wsteth(10),
    ]);
  });

  it('WETH on L1 stakes into stETH and wraps into wstETH', () => {
    expect(getTokenOutList({ token: 'weth', chainId: 1 }, available)).toEqual([
      steth(1),
      wsteth(1),
    ]);
  });

  it('nothing on a chain staking does not cover', () => {
    expect(getTokenOutList({ token: 'eth', chainId: 8453 }, available)).toEqual(
      [],
    );
  });
});

describe('routableTokenOut', () => {
  it('keeps a tokenOut tokenIn stakes into, as the same object', () => {
    const tokenOut = wsteth(1);
    expect(
      routableTokenOut(
        { tokenIn: { token: 'eth', chainId: 1 }, tokenOut },
        available,
      ),
    ).toBe(tokenOut);
  });

  it('picks the first option of tokenIn otherwise', () => {
    expect(
      routableTokenOut(
        { tokenIn: { token: 'eth', chainId: 10 }, tokenOut: steth(1) },
        available,
      ),
    ).toEqual(wsteth(10));
  });
});
