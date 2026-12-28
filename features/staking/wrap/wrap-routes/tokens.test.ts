import { getWrapTokenOut } from './tokens';

const MAINNET = 1;
const OPTIMISM = 10;

describe('getWrapTokenOut', () => {
  it('wstETH gives stETH, the rest wstETH, on the same chain', () => {
    expect(getWrapTokenOut({ token: 'wsteth', chainId: OPTIMISM })).toEqual({
      token: 'steth',
      chainId: OPTIMISM,
    });
    expect(getWrapTokenOut({ token: 'eth', chainId: MAINNET })).toEqual({
      token: 'wsteth',
      chainId: MAINNET,
    });
  });
});
