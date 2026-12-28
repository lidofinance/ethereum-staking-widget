import { HTMLElement } from 'node-html-parser';

import { ipfsHeadDefaultsPlugin } from '../ipfs-head-defaults-plugin';
import { parseHtml } from '../parse-html';

const transform = (html: string) => {
  const { transformIndexHtml } = ipfsHeadDefaultsPlugin();
  return (transformIndexHtml as (html: string) => string)(html);
};

const HTML = `<!doctype html><html><head>
<script>theme()</script>
<meta charset="utf-8" />
<link rel="icon" href="/favicon.ico" />
</head><body></body></html>`;

describe('ipfsHeadDefaultsPlugin', () => {
  it('puts the policy before everything it has to cover', () => {
    const head = parseHtml(transform(HTML)).querySelector('head');
    const [first, second, ...rest] = (head?.childNodes ?? []).filter(
      (node) => node instanceof HTMLElement,
    );
    expect(first.getAttribute('charset')).toBe('utf-8');
    expect(second.getAttribute('http-equiv')).toBe('Content-Security-Policy');
    expect(rest.some(({ tagName }) => tagName === 'SCRIPT')).toBe(true);
  });

  it('keeps one charset and one policy', () => {
    const html = transform(HTML);
    expect(html.match(/charset=/g)).toHaveLength(1);
    expect(html.match(/Content-Security-Policy/g)).toHaveLength(1);
  });

  it('fails on a page without a charset', () => {
    expect(() => transform('<html><head></head></html>')).toThrow('charset');
  });
});
