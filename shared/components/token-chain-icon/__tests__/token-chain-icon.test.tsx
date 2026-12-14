import { renderToStaticMarkup } from 'react-dom/server';

import { CHAINS } from 'consts/chains';

import { TokenChainIcon } from '../token-chain-icon';

// SVG imports are not React components in tests
vi.mock('utils/get-token-icon', () => ({
  getTokenIcon: (token: string) =>
    token === 'USDe' ? <svg data-earn-art="" /> : null,
}));

const svgCount = (html: string) => html.split('<svg').length - 1;

describe('TokenChainIcon', () => {
  it('draws the app-ui art of a common token, with the chain badge', () => {
    const html = renderToStaticMarkup(
      <TokenChainIcon token="ETH" chainId={CHAINS.Mainnet} />,
    );
    expect(svgCount(html)).toBe(2);
  });

  it('draws the Earn art of a token that app-ui has no art for', () => {
    const html = renderToStaticMarkup(
      <TokenChainIcon token="USDe" chainId={CHAINS.Mainnet} />,
    );
    expect(html).toContain('data-earn-art');
    expect(svgCount(html)).toBe(2);
  });

  it('draws only the chain badge for a token without art', () => {
    const html = renderToStaticMarkup(
      <TokenChainIcon token="XYZ" chainId={CHAINS.Mainnet} />,
    );
    expect(svgCount(html)).toBe(1);
  });
});
