import { renderToStaticMarkup } from 'react-dom/server';

import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';

import { useConnectWallet } from '../use-connect-wallet';

const state = vi.hoisted(() => ({
  allowed: true,
  connect: vi.fn(),
  track: vi.fn(),
}));

vi.mock('reef-knot', () => ({
  useConnectionFlow: () => ({ startConnection: state.connect }),
}));

vi.mock('config/user-config', () => ({
  useUserConfig: () => ({ isWalletConnectionAllowed: state.allowed }),
}));

vi.mock('utils/track-matomo-event', () => ({
  trackMatomoEvent: state.track,
}));

const renderHook = () => {
  let value: ReturnType<typeof useConnectWallet> | undefined;
  const Probe = () => {
    value = useConnectWallet();
    return null;
  };
  renderToStaticMarkup(<Probe />);
  return value as ReturnType<typeof useConnectWallet>;
};

describe('useConnectWallet', () => {
  beforeEach(() => {
    state.allowed = true;
    state.connect.mockReset();
    state.track.mockReset();
  });

  it('connects and tracks the matomo event when allowed', () => {
    const { handleConnect, isWalletConnectionAllowed } = renderHook();
    handleConnect();
    expect(isWalletConnectionAllowed).toBe(true);
    expect(state.connect).toHaveBeenCalledTimes(1);
    expect(state.track).toHaveBeenCalledWith(
      MATOMO_CLICK_EVENTS_TYPES.connectWallet,
    );
  });

  it('does not connect when not allowed', () => {
    state.allowed = false;
    const { handleConnect, isWalletConnectionAllowed } = renderHook();
    handleConnect();
    expect(isWalletConnectionAllowed).toBe(false);
    expect(state.connect).not.toHaveBeenCalled();
  });
});
