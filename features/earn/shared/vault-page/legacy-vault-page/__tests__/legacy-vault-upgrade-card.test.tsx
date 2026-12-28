import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';

import { LegacyVaultUpgradeCard } from '../legacy-vault-upgrade-card';

type MockState = {
  isWalletConnected: boolean;
  isDepositGeoAvailable: boolean;
  isDepositEnabled: boolean;
  balances: Partial<Record<string, bigint>>;
  drawer: { isOpen: boolean }[];
};

const state = vi.hoisted((): MockState => ({
  isWalletConnected: true,
  isDepositGeoAvailable: true,
  isDepositEnabled: true,
  balances: {},
  drawer: [],
}));

// SVG imports are not transformed in unit tests
vi.mock('assets/earn', () => ({
  UpgradeEarnEthIllustration: () => <svg data-testid="illustration" />,
}));
vi.mock('modules/web3', () => ({
  useDappStatus: () => ({ isWalletConnected: state.isWalletConnected }),
}));
vi.mock('features/earn/shared/hooks/use-earn-geo-gate', () => ({
  useEarnGeoGate: () => ({
    isDepositGeoAvailable: state.isDepositGeoAvailable,
  }),
}));
vi.mock('features/earn/vault-eth/hooks/use-vault-available', () => ({
  useEthVaultAvailable: () => ({ isDepositEnabled: state.isDepositEnabled }),
}));
vi.mock(
  'features/earn/vault-eth/upgrade-assets/use-upgradable-token-balances',
  () => ({
    useUpgradableTokenBalances: () => ({ balances: state.balances }),
  }),
);
vi.mock('utils/track-matomo-event', () => ({ trackMatomoEvent: vi.fn() }));
vi.mock('features/earn/shared/drawer-right', () => ({
  DrawerRight: (props: { isOpen: boolean }) => {
    state.drawer.push(props);
    return null;
  },
}));
const render = () =>
  renderToStaticMarkup(
    <MemoryRouter>
      <LegacyVaultUpgradeCard token="dvsteth" />
    </MemoryRouter>,
  );

beforeEach(() => {
  state.isWalletConnected = true;
  state.isDepositGeoAvailable = true;
  state.isDepositEnabled = true;
  state.balances = { dvsteth: 5n, streth: 0n };
  state.drawer = [];
});

describe('LegacyVaultUpgradeCard', () => {
  it('renders for a holder of the vault token', () => {
    const html = render();
    expect(html).toContain('data-testid="legacy-upgrade-card"');
    expect(html).toContain('Upgrade to EarnETH');
    expect(html).toContain('No unstaking. Rewards keep accruing');
    expect(html).toContain('data-testid="legacy-upgrade-how-it-works"');
  });

  it('links to the EarnETH deposit page', () => {
    const html = render();
    const cta = html.match(/<a[^>]*data-testid="legacy-upgrade-button"[^>]*>/);
    expect(cta?.[0]).toContain('href="/earn/eth/deposit"');
  });

  it('keeps the drawer closed until the user asks for it', () => {
    render();
    expect(state.drawer.at(-1)).toMatchObject({ isOpen: false });
  });

  it.each([
    ['the wallet is not connected', () => (state.isWalletConnected = false)],
    ['the region is blocked', () => (state.isDepositGeoAvailable = false)],
    ['EarnETH deposits are paused', () => (state.isDepositEnabled = false)],
    ['the balance is loading', () => (state.balances = {})],
    ['the balance is zero', () => (state.balances = { dvsteth: 0n })],
    [
      'only another token has a balance',
      () => (state.balances = { dvsteth: 0n, streth: 7n }),
    ],
  ])('renders nothing when %s', (_, arrange) => {
    arrange();
    expect(render()).toBe('');
  });
});
