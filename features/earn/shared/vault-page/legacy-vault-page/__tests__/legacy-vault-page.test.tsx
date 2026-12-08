import { renderToStaticMarkup } from 'react-dom/server';

import { LegacyVaultHero } from '../legacy-vault-hero';
import { LegacyVaultPosition } from '../legacy-vault-position';

vi.mock('shared/formatters/format-large-amount', () => ({
  FormatLargeAmount: ({ amount }: { amount?: number | null }) =>
    `$${String(amount)}`,
}));
vi.mock('shared/formatters/format-token', () => ({
  FormatToken: ({ amount, symbol }: { amount?: bigint; symbol: string }) =>
    `${String(amount)} ${symbol}`,
}));
vi.mock('shared/formatters/format-price', () => ({
  FormatPrice: ({ amount }: { amount?: number }) => `$${String(amount)}`,
}));
// SVG imports are not transformed in unit tests
vi.mock('assets/earn/allocation/chain/ethereum.svg', () => ({
  ReactComponent: () => null,
}));

const text = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

type HeroProps = Partial<Parameters<typeof LegacyVaultHero>[0]>;

const renderHero = (props: HeroProps = {}) =>
  renderToStaticMarkup(
    <LegacyVaultHero
      title="Lido DVV"
      description="About the vault"
      illustration={<svg data-testid="illustration" />}
      tvl={{ value: 2_900_000 }}
      isUpgradable
      {...props}
    />,
  );

describe('LegacyVaultHero', () => {
  it('renders the title, the description and the TVL', () => {
    const html = renderHero();
    expect(text(html)).toContain('Lido DVV');
    expect(text(html)).toContain('About the vault');
    expect(text(html)).toContain('$2900000');
    expect(html).toContain('data-testid="illustration"');
  });

  it('shows the "Upgrading" tag only for an upgradable vault', () => {
    expect(renderHero()).toContain('data-testid="upgrading-badge"');
    expect(renderHero({ isUpgradable: false })).not.toContain(
      'data-testid="upgrading-badge"',
    );
  });

  it('shows the notice only for a deprecated vault', () => {
    expect(renderHero()).not.toContain('data-testid="deprecated-notice"');
    const html = renderHero({ isDeprecated: true });
    expect(html).toContain('data-testid="deprecated-notice"');
    expect(text(html)).toContain(
      'This vault is no longer accepting new deposits.',
    );
  });
});

describe('LegacyVaultPosition', () => {
  it('renders every group with its tokens and actions', () => {
    const html = renderToStaticMarkup(
      <LegacyVaultPosition
        groups={[
          {
            caption: 'Your position',
            tokens: [
              {
                symbol: 'DVstETH',
                icon: <svg />,
                amount: 12n,
                usdAmount: 100,
                action: <span data-testid="go-to-upgrade" />,
              },
            ],
          },
          {
            caption: 'Points',
            tokens: [{ symbol: 'Mellow', icon: <svg />, amount: 5n }],
          },
        ]}
      />,
    );
    expect(text(html)).toContain('Your position');
    expect(text(html)).toContain('12 DVstETH');
    expect(text(html)).toContain('$100');
    expect(html).toContain('data-testid="go-to-upgrade"');
    expect(text(html)).toContain('Points');
    expect(text(html)).toContain('5 Mellow');
  });

  it('shows a skeleton instead of a loading amount', () => {
    const html = renderToStaticMarkup(
      <LegacyVaultPosition
        groups={[
          {
            caption: 'Your position',
            tokens: [
              { symbol: 'GG', icon: <svg />, amount: 1n, isLoading: true },
            ],
          },
        ]}
      />,
    );
    expect(html).not.toContain('data-testid="GG-amount"');
  });

  it('shows the requests at the bottom of the card', () => {
    const html = renderToStaticMarkup(
      <LegacyVaultPosition
        groups={[
          {
            caption: 'Your position',
            tokens: [{ symbol: 'GG', icon: <svg />, amount: 1n }],
          },
        ]}
        requests={<div data-testid="vault-requests">1 wstETH withdrawing</div>}
      />,
    );
    expect(html).toContain('data-testid="vault-requests"');
    expect(html.indexOf('vault-requests')).toBeGreaterThan(
      html.indexOf('GG-amount'),
    );
  });
});
