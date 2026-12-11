import { TOKEN_SYMBOLS } from 'consts/tokens';
import { renderHook } from 'shared/test-utils/tx-test-utils';

import { useEthVaultDepositBlockedMessage } from './deposit-blocked-message';

const { useEthVaultAvailable, useEarnGeoGate, useEthVaultDepositRequest } =
  vi.hoisted(() => ({
    useEthVaultAvailable: vi.fn(),
    useEarnGeoGate: vi.fn(),
    useEthVaultDepositRequest: vi.fn(),
  }));

vi.mock('../hooks/use-vault-available', () => ({ useEthVaultAvailable }));
vi.mock('features/earn/shared/hooks/use-earn-geo-gate', () => ({
  useEarnGeoGate,
}));
vi.mock('./hooks/use-deposit-request', () => ({ useEthVaultDepositRequest }));

const available = { isEthVaultAvailable: true, isDepositEnabled: true };
const allowedRegion = { isGeoChecking: false, isDepositGeoAvailable: true };
const restrictedRegion = { ...allowedRegion, isDepositGeoAvailable: false };
const pendingRequest = { isClaimable: false };

describe('useEthVaultDepositBlockedMessage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useEthVaultAvailable.mockReturnValue(available);
    useEarnGeoGate.mockReturnValue(allowedRegion);
    useEthVaultDepositRequest.mockReturnValue(undefined);
  });

  it('reports the pause before a region check or a pending deposit', () => {
    const depositPauseReasonText = 'Deposits will resume after maintenance.';
    useEthVaultAvailable.mockReturnValue({
      ...available,
      isDepositEnabled: false,
      depositPauseReasonText,
    });
    useEarnGeoGate.mockReturnValue({
      ...restrictedRegion,
      isGeoChecking: true,
    });
    useEthVaultDepositRequest.mockReturnValue(pendingRequest);

    expect(
      renderHook(() => useEthVaultDepositBlockedMessage(TOKEN_SYMBOLS.eth)),
    ).toBe(depositPauseReasonText);
  });

  it.each([
    { isGeoChecking: true, message: 'Checking your region' },
    { isGeoChecking: false, message: 'Not available in your region' },
  ])(
    'reports "$message" before a pending deposit',
    ({ isGeoChecking, message }) => {
      useEarnGeoGate.mockReturnValue({ ...restrictedRegion, isGeoChecking });
      useEthVaultDepositRequest.mockReturnValue(pendingRequest);

      expect(
        renderHook(() => useEthVaultDepositBlockedMessage(TOKEN_SYMBOLS.eth)),
      ).toBe(message);
    },
  );

  it.each([
    [TOKEN_SYMBOLS.eth, 'eth', 'ETH'],
    [TOKEN_SYMBOLS.wsteth, 'wsteth', 'wstETH'],
    [TOKEN_SYMBOLS.steth, 'wsteth', 'stETH (which is wrapped into wstETH)'],
  ])(
    'locks %s when there is a pending deposit in the %s queue',
    (token, queue, name) => {
      useEthVaultDepositRequest.mockReturnValue(pendingRequest);

      expect(renderHook(() => useEthVaultDepositBlockedMessage(token))).toBe(
        `You already have a pending request in ${name}. To create a new deposit, please select a different token or cancel the existing deposit.`,
      );
      expect(useEthVaultDepositRequest).toHaveBeenCalledWith({ token: queue });
    },
  );

  it('allows deposits without a previous request', () => {
    expect(
      renderHook(() => useEthVaultDepositBlockedMessage(TOKEN_SYMBOLS.eth)),
    ).toBeUndefined();
  });

  it('allows deposits once the previous request is claimable', () => {
    useEthVaultDepositRequest.mockReturnValue({ isClaimable: true });

    expect(
      renderHook(() => useEthVaultDepositBlockedMessage(TOKEN_SYMBOLS.eth)),
    ).toBeUndefined();
  });
});
