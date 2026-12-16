import {
  followChain,
  isSameTokenOnChain,
  keepOrFirst,
  pickTokenOnChain,
} from './token-on-chain';

const steth = { token: 'steth', chainId: 1 };
const wsteth = { token: 'wsteth', chainId: 1 };

describe('token on chain', () => {
  it('isSameTokenOnChain compares token and chain', () => {
    expect(isSameTokenOnChain(steth, { token: 'steth', chainId: 1 })).toBe(
      true,
    );
    expect(isSameTokenOnChain(steth, { token: 'steth', chainId: 10 })).toBe(
      false,
    );
  });

  it('keepOrFirst keeps a listed value as the same object', () => {
    const value = { ...wsteth };
    expect(keepOrFirst(value, [steth, wsteth])).toBe(value);
  });

  it('keepOrFirst falls back to the first, or the value for an empty list', () => {
    expect(keepOrFirst({ token: 'eth', chainId: 1 }, [steth])).toBe(steth);
    const value = { ...steth };
    expect(keepOrFirst(value, [])).toBe(value);
  });
});

describe('pickTokenOnChain', () => {
  const list = [
    { token: 'weth', chainId: 10 },
    { token: 'eth', chainId: 10 },
    { token: 'steth', chainId: 560048 },
    { token: 'wsteth', chainId: 560048 },
  ];

  it('keeps the token on the new chain when the list has it', () => {
    expect(pickTokenOnChain(list, { token: 'eth', chainId: 1 }, 10)).toEqual({
      token: 'eth',
      chainId: 10,
    });
    expect(
      pickTokenOnChain(list, { token: 'wsteth', chainId: 1 }, 560048),
    ).toEqual({ token: 'wsteth', chainId: 560048 });
  });

  it('otherwise takes the first of the chain, in list order', () => {
    expect(pickTokenOnChain(list, { token: 'usdc', chainId: 1 }, 10)).toEqual({
      token: 'weth',
      chainId: 10,
    });
  });

  it('is undefined for a chain the list does not have', () => {
    expect(
      pickTokenOnChain(list, { token: 'steth', chainId: 1 }, 42161),
    ).toBeUndefined();
  });
});

describe('followChain', () => {
  // L1 and Optimism have stETH and wstETH, Base (8453) neither
  const list = [
    { token: 'steth', chainId: 1 },
    { token: 'wsteth', chainId: 1 },
    { token: 'steth', chainId: 10 },
    { token: 'wsteth', chainId: 10 },
  ];
  const toOptimism = { chainId: 10, defaultChainId: 1 };
  const toBase = { chainId: 8453, defaultChainId: 1 };

  it('moves the token to the new chain', () => {
    expect(
      followChain(list, { token: 'wsteth', chainId: 1 }, toOptimism),
    ).toEqual({ token: 'wsteth', chainId: 10 });
  });

  it('keeps a token already on the chain as the same object', () => {
    const current = { token: 'eth', chainId: 10 };
    expect(followChain(list, current, toOptimism)).toBe(current);
  });

  it('goes to the default chain when the new one has none of the tokens', () => {
    expect(followChain(list, { token: 'wsteth', chainId: 10 }, toBase)).toEqual(
      { token: 'wsteth', chainId: 1 },
    );
  });

  it('keeps a token already on the default chain as the same object', () => {
    const current = { token: 'steth', chainId: 1 };
    expect(followChain(list, current, toBase)).toBe(current);
  });

  it('stays when neither chain has any of the tokens', () => {
    const current = { token: 'steth', chainId: 10 };
    expect(
      followChain(list, current, { chainId: 8453, defaultChainId: 42161 }),
    ).toBe(current);
  });
});
