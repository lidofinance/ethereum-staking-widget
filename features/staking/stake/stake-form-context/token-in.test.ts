import { config } from 'config';

import {
  DEFAULT_TOKEN_IN,
  isStakeTokenIn,
  isTokenInRoutable,
  routableTokenIn,
} from './token-in';

const L1 = config.defaultChain;
// an L2 with fast staking, and one with wrapping only (no stake route)
const OPTIMISM = 10;
const UNICHAIN = 130;

// what staking gives on the page's chains (no stake-out on Unichain)
const TOKENS_OUT = [
  { token: 'steth', chainId: L1 },
  { token: 'wsteth', chainId: L1 },
  { token: 'wsteth', chainId: OPTIMISM },
] as const;

describe('isStakeTokenIn', () => {
  it('accepts ETH and WETH only', () => {
    expect(isStakeTokenIn('eth')).toBe(true);
    expect(isStakeTokenIn('weth')).toBe(true);
    expect(isStakeTokenIn('steth')).toBe(false);
  });
});

describe('routableTokenIn', () => {
  it('keeps a token some route takes, the same object', () => {
    const onOptimism = { token: 'eth', chainId: OPTIMISM } as const;
    expect(isTokenInRoutable(onOptimism, TOKENS_OUT)).toBe(true);
    expect(routableTokenIn(onOptimism, TOKENS_OUT)).toBe(onOptimism);
  });

  it('drops a token no route takes to the default', () => {
    const onUnichain = { token: 'eth', chainId: UNICHAIN } as const;
    expect(isTokenInRoutable(onUnichain, TOKENS_OUT)).toBe(false);
    expect(routableTokenIn(onUnichain, TOKENS_OUT)).toBe(DEFAULT_TOKEN_IN);
  });

  it('keeps the token when the default has no route either', () => {
    const onUnichain = { token: 'eth', chainId: UNICHAIN } as const;
    expect(routableTokenIn(onUnichain, [])).toBe(onUnichain);
  });
});
