import { describe, expect, it } from 'vitest';

import { resolveQueryTokenIn } from './query-token-in';

const ARGS = {
  current: { token: 'steth', chainId: 1 },
  chainIds: [1, 10],
  tokens: [
    { token: 'steth', chainId: 1 },
    { token: 'wsteth', chainId: 1 },
    { token: 'wsteth', chainId: 10 },
    { token: 'steth', chainId: 10 },
  ],
};

describe('resolveQueryTokenIn', () => {
  it('picks the asked token, any case', () => {
    expect(resolveQueryTokenIn({ tokenIn: 'wstETH' }, ARGS)).toEqual({
      token: 'wsteth',
      chainId: 1,
    });
  });

  it('picks the token on the asked chain', () => {
    expect(
      resolveQueryTokenIn({ chain: '10', tokenIn: 'steth' }, ARGS),
    ).toEqual({ token: 'steth', chainId: 10 });
  });

  it('keeps the current token when only the chain is asked and has it', () => {
    expect(resolveQueryTokenIn({ chain: '10' }, ARGS)).toEqual({
      token: 'steth',
      chainId: 10,
    });
  });

  it('drops invalid params to the first valid option', () => {
    expect(resolveQueryTokenIn({ tokenIn: 'eth' }, ARGS)).toEqual({
      token: 'steth',
      chainId: 1,
    });
    expect(
      resolveQueryTokenIn({ chain: '999', tokenIn: 'wsteth' }, ARGS),
    ).toEqual({ token: 'wsteth', chainId: 1 });
  });
});
