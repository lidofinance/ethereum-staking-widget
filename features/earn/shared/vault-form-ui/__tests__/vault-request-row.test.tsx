import { renderToStaticMarkup } from 'react-dom/server';

import { VaultRequestRow } from '../vault-request-row';

vi.mock('shared/formatters/format-token', () => ({
  FormatToken: ({ amount, symbol }: { amount?: bigint; symbol: string }) =>
    `${String(amount)} ${symbol}`,
}));

const text = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

describe('VaultRequestRow', () => {
  it('shows a pending withdrawal without an action', () => {
    const html = renderToStaticMarkup(
      <VaultRequestRow amount={5n} symbol="earnETH" status="withdrawing" />,
    );
    expect(text(html)).toBe('5 earnETH withdrawing');
    expect(html).not.toContain('<button');
  });

  it('shows a claimable request with the action', () => {
    const html = renderToStaticMarkup(
      <VaultRequestRow
        amount={5n}
        symbol="wstETH"
        status="ready"
        action={{ label: 'Claim', onClick: vi.fn() }}
      />,
    );
    expect(text(html)).toBe('5 wstETH ready to claim Claim');
    expect(html).toContain('data-testid="request-claim"');
  });

  it('disables the action while a transaction is running', () => {
    const html = renderToStaticMarkup(
      <VaultRequestRow
        amount={5n}
        symbol="USDe"
        status="depositing"
        action={{ label: 'Cancel', onClick: vi.fn(), disabled: true }}
      />,
    );
    expect(html).toMatch(/<button[^>]*disabled/);
  });
});
