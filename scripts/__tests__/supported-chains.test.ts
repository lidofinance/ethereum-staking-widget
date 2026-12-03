import { describe, expect, it } from 'vitest';

import {
  DEFAULT_CHAIN_FALLBACK,
  enforceChainEnvs,
} from '../supported-chains.mjs';

describe('enforceChainEnvs', () => {
  it('keeps a list that already has the default chain first, once', () => {
    expect(
      enforceChainEnvs({ DEFAULT_CHAIN: '1', SUPPORTED_CHAINS: '1,10,8453' }),
    ).toEqual({ defaultChain: 1, supportedChains: [1, 10, 8453], issues: [] });
  });

  it('adds a default chain the list misses, first', () => {
    const env = enforceChainEnvs({
      DEFAULT_CHAIN: '1',
      SUPPORTED_CHAINS: '10,8453',
    });
    expect(env.supportedChains).toEqual([1, 10, 8453]);
    expect(env.issues).toEqual([
      'DEFAULT_CHAIN 1 is not in SUPPORTED_CHAINS: added first',
    ]);
  });

  it('moves the default chain first, the rest in the env order', () => {
    const env = enforceChainEnvs({
      DEFAULT_CHAIN: '1',
      SUPPORTED_CHAINS: '10,1,8453',
    });
    expect(env.supportedChains).toEqual([1, 10, 8453]);
    expect(env.issues).toEqual([
      'DEFAULT_CHAIN 1 is not first in SUPPORTED_CHAINS: moved first',
    ]);
  });

  it('keeps each chain once', () => {
    const env = enforceChainEnvs({
      DEFAULT_CHAIN: '1',
      SUPPORTED_CHAINS: '1,10,10,1',
    });
    expect(env.supportedChains).toEqual([1, 10]);
    expect(env.issues).toEqual([
      'SUPPORTED_CHAINS has duplicates: each chain is kept once',
    ]);
  });

  it('drops entries that are not numbers, reads padded ones', () => {
    const env = enforceChainEnvs({
      DEFAULT_CHAIN: '1',
      SUPPORTED_CHAINS: '1, 10,,abc',
    });
    expect(env.supportedChains).toEqual([1, 10]);
    expect(env.issues).toEqual([
      'SUPPORTED_CHAINS has entries that are not numbers: dropped',
    ]);
  });

  it('supports only the default chain without a list', () => {
    expect(enforceChainEnvs({ DEFAULT_CHAIN: '1' })).toEqual({
      defaultChain: 1,
      supportedChains: [1],
      issues: ['SUPPORTED_CHAINS is not set: only 1 is supported'],
    });
  });

  it('falls back to the same default chain in the list and on its own', () => {
    const env = enforceChainEnvs({});
    expect(env.defaultChain).toBe(DEFAULT_CHAIN_FALLBACK);
    expect(env.supportedChains).toEqual([DEFAULT_CHAIN_FALLBACK]);
  });

  it('puts the fallback default chain first too', () => {
    const env = enforceChainEnvs({ SUPPORTED_CHAINS: '1,10' });
    expect(env.supportedChains).toEqual([DEFAULT_CHAIN_FALLBACK, 1, 10]);
  });
});
