import { zeroAddress } from 'viem';
import { describe, expect, it, vi } from 'vitest';

import { TOKENS } from 'consts/tokens';

import { findHeldBalance } from './steth-holdings';

import type { CrossStakingChainPositionToken } from 'modules/web3';

// an L2 with wstETH and no L2 stETH
const WSTETH_ONLY_CHAIN = 1001;
const OTHER_CHAIN = 1002;

vi.mock('config/networks/token-address', () => ({
  getTokenAddress: (chainId: number, token: string) =>
    token === TOKENS.wsteth || chainId !== WSTETH_ONLY_CHAIN
      ? zeroAddress
      : undefined,
}));

const heldWsteth = (
  chainId: number,
  balance: bigint,
): CrossStakingChainPositionToken => ({
  token: TOKENS.wsteth,
  tokenLabel: 'wstETH',
  chainId,
  tokenAddress: zeroAddress,
  balance,
});

describe('findHeldBalance on an L2 with wstETH only', () => {
  const tokens = [heldWsteth(WSTETH_ONLY_CHAIN, 5n)];

  it('reads the held wstETH', () => {
    expect(findHeldBalance(tokens, WSTETH_ONLY_CHAIN, TOKENS.wsteth)).toBe(5n);
  });

  it('counts the missing stETH as none', () => {
    expect(findHeldBalance(tokens, WSTETH_ONLY_CHAIN, TOKENS.steth)).toBe(0n);
  });

  it('leaves a token the chain has but no balance came for unknown', () => {
    expect(
      findHeldBalance([], WSTETH_ONLY_CHAIN, TOKENS.wsteth),
    ).toBeUndefined();
  });

  it('ignores the same token on another chain', () => {
    expect(findHeldBalance(tokens, OTHER_CHAIN, TOKENS.wsteth)).toBeUndefined();
  });
});
