import { renderHook } from 'shared/test-utils/tx-test-utils';

import { useVaultFormStatus } from '../use-vault-form-status';

const { useDappStatus } = vi.hoisted(() => ({ useDappStatus: vi.fn() }));

vi.mock('modules/web3', () => ({ useDappStatus }));

describe('useVaultFormStatus', () => {
  it('allows submission when the vault is available and the wallet is active', () => {
    useDappStatus.mockReturnValue({ isDappActive: true });

    expect(
      renderHook(() => useVaultFormStatus({ isVaultAvailable: true })),
    ).toStrictEqual({ hasWallet: true, disabledReason: undefined });
  });

  it('passes the block reason through for an available vault', () => {
    useDappStatus.mockReturnValue({ isDappActive: true });
    const blockedMessage = 'Checking your region';

    expect(
      renderHook(() =>
        useVaultFormStatus({ isVaultAvailable: true, blockedMessage }),
      ),
    ).toStrictEqual({ hasWallet: true, disabledReason: blockedMessage });
  });

  it('blocks an unavailable vault before reporting the action reason', () => {
    useDappStatus.mockReturnValue({ isDappActive: false });

    expect(
      renderHook(() =>
        useVaultFormStatus({
          isVaultAvailable: false,
          blockedMessage: 'Checking your region',
        }),
      ),
    ).toStrictEqual({
      hasWallet: false,
      disabledReason: 'Temporarily unavailable',
    });
  });

  it('requires an active wallet even when a wallet is connected', () => {
    useDappStatus.mockReturnValue({
      isDappActive: false,
      isWalletConnected: true,
    });

    expect(
      renderHook(() => useVaultFormStatus({ isVaultAvailable: true })),
    ).toStrictEqual({ hasWallet: false, disabledReason: undefined });
  });
});
