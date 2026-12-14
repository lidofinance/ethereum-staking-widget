import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { PublicClient } from 'viem';

const state = vi.hoisted(() => ({
  earneth: 0n,
  earnusd: 0n,
  getWithdrawalParams: vi.fn(async () => ({ assets: 7n })),
  getUsdWithdrawalParams: vi.fn(async () => ({ assets: 9n })),
}));

vi.mock('../../vault-eth/contracts', () => ({
  getShareManagerContractEARNETH: () => ({
    read: { balanceOf: async () => state.earneth },
  }),
}));
vi.mock('../../vault-usd/contracts', () => ({
  getShareManagerEARNUSD: () => ({
    read: { balanceOf: async () => state.earnusd },
  }),
}));
vi.mock('../../vault-eth/withdraw/utils', () => ({
  getWithdrawalParams: state.getWithdrawalParams,
}));
vi.mock('../../vault-usd/withdraw/utils', () => ({
  getUsdWithdrawalParams: state.getUsdWithdrawalParams,
}));

import { readEarnVaultHoldings } from '../read-earn-vault-holdings';

const args = {
  publicClient: {} as PublicClient,
  address: '0x00000000000000000000000000000000000000a1' as const,
};

describe('readEarnVaultHoldings', () => {
  beforeEach(() => {
    state.getWithdrawalParams.mockClear();
    state.getUsdWithdrawalParams.mockClear();
  });

  it('values the shares in wstETH and USDC', async () => {
    state.earneth = 2n;
    state.earnusd = 3n;

    await expect(readEarnVaultHoldings(args)).resolves.toEqual({
      earneth: 2n,
      earnusd: 3n,
      earnethInWsteth: 7n,
      earnusdInUsdc: 9n,
    });
  });

  it('does not value a vault without shares', async () => {
    state.earneth = 0n;
    state.earnusd = 0n;

    await expect(readEarnVaultHoldings(args)).resolves.toEqual({
      earneth: 0n,
      earnusd: 0n,
      earnethInWsteth: 0n,
      earnusdInUsdc: 0n,
    });
    expect(state.getWithdrawalParams).not.toHaveBeenCalled();
    expect(state.getUsdWithdrawalParams).not.toHaveBeenCalled();
  });
});
