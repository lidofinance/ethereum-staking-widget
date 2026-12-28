import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import { keyByChain } from '../building-blocks';
import { defineQueryKeys, keyWithoutArgs } from '../define-query-keys';

const keys = defineQueryKeys('test', {
  version: keyWithoutArgs(),
  stake: {
    limit: keyByChain(),
    fast: { rate: keyByChain<{ token: string }>() },
  },
});

describe('defineQueryKeys', () => {
  it('builds a key from its scopes and ends it with the args', () => {
    expect(keys.stake.fast.rate({ chainId: 1, token: 'eth' })).toEqual([
      'test',
      'stake',
      'fast',
      'rate',
      { chainId: 1, token: 'eth' },
    ]);
  });

  it('leaves a key without args at its path', () => {
    expect(keys.version()).toEqual(['test', 'version']);
  });

  it('gives every scope and leaf the prefix of the keys under it', () => {
    expect(keys.all).toEqual(['test']);
    expect(keys.stake.all).toEqual(['test', 'stake']);
    expect(keys.stake.limit.all).toEqual(['test', 'stake', 'limit']);
  });

  it('matches a scope and a subset of args in the cache', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(keys.stake.limit({ chainId: 1 }), 'limit 1');
    queryClient.setQueryData(keys.stake.limit({ chainId: 10 }), 'limit 10');
    queryClient.setQueryData(
      keys.stake.fast.rate({ chainId: 1, token: 'eth' }),
      'rate',
    );
    queryClient.setQueryData(keys.version(), 'version');

    const findData = (queryKey: readonly unknown[]) =>
      queryClient.getQueriesData({ queryKey }).map(([, data]) => data);

    expect(findData(keys.stake.all)).toEqual(['limit 1', 'limit 10', 'rate']);
    expect(findData(keys.stake.limit.all)).toEqual(['limit 1', 'limit 10']);
    expect(findData([...keys.stake.limit.all, { chainId: 10 }])).toEqual([
      'limit 10',
    ]);
  });

  it('rejects a node named after the scope prefix', () => {
    expect(() =>
      defineQueryKeys('test', { nested: { all: keyWithoutArgs() } } as never),
    ).toThrow('"all" is reserved');
  });
});
