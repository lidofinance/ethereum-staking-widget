import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  CONFIG_MANIFEST_SSI_ELEMENT,
  configManifestEmbedPlugin,
} from '../config-manifest-embed-plugin';

type Handler = (html: string) => string;

const setup = (command: 'serve' | 'build', isIpfs: boolean): Handler => {
  const plugin = configManifestEmbedPlugin('/root', isIpfs);
  (plugin.configResolved as (c: { command: string }) => void)({ command });
  return (plugin.transformIndexHtml as { handler: Handler }).handler;
};

const EMPTY_ELEMENT =
  '<script type="application/json" id="config-manifest"></script>';

describe('configManifestEmbedPlugin', () => {
  it('index.html carries the SSI element byte-for-byte', () => {
    const html = readFileSync(
      resolve(__dirname, '../../../index.html'),
      'utf-8',
    );
    expect(html).toContain(CONFIG_MANIFEST_SSI_ELEMENT);
  });

  it('keeps the SSI element in the web build', () => {
    const html = `<head>${CONFIG_MANIFEST_SSI_ELEMENT}</head>`;
    expect(setup('build', false)(html)).toBe(html);
  });

  it.each([
    ['dev serve', 'serve', false],
    ['IPFS build', 'build', true],
  ] as const)('empties the element in %s', (_name, command, isIpfs) => {
    const html = `<head>${CONFIG_MANIFEST_SSI_ELEMENT}</head>`;
    expect(setup(command, isIpfs)(html)).toBe(`<head>${EMPTY_ELEMENT}</head>`);
  });

  it('fails when index.html lost the element', () => {
    expect(() => setup('build', false)('<head></head>')).toThrow(
      /lost the .* element/,
    );
  });
});
