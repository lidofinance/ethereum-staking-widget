import { describe, expect, it } from 'vitest';

import { NOT_FOUND_TITLE } from 'shared/seo';

import { parseHtml } from '../parse-html';
import {
  appendJsonLd,
  moveModuleLoadingAfterContent,
  notFoundPageHtml,
  removeModulePreloads,
} from '../prerendered-html';

const IMPORT_MAP =
  '<script type="importmap">{"integrity":{"/a.js":"sha384-x"}}</script>';
const PRELOAD_A = '<link rel="modulepreload" href="/assets/a.js">';
const PRELOAD_SERVER = '<link rel="modulepreload" href="/assets/server.js">';
const ENTRY = '<script type="module" src="/assets/index.js"></script>';
const INLINE = '<script>window.x=1</script>';
const STYLES = '<link rel="stylesheet" href="/assets/index.css">';

const page = (head: string) =>
  parseHtml(
    `<html><head>${head}</head><body><div id="root"><main>text</main></div></body></html>`,
  );

describe('moveModuleLoadingAfterContent', () => {
  it('moves the import map, preloads and the module script below the content, in order', () => {
    const doc = page(
      `${IMPORT_MAP}${PRELOAD_A}${INLINE}<title>T</title>${ENTRY}${STYLES}`,
    );

    moveModuleLoadingAfterContent(doc);

    expect(doc.querySelector('head')?.innerHTML).toBe(
      `${INLINE}<title>T</title>${STYLES}`,
    );
    expect(doc.querySelector('body')?.innerHTML).toBe(
      `<div id="root"><main>text</main></div>${IMPORT_MAP}${PRELOAD_A}${ENTRY}`,
    );
  });

  it('keeps the import map bytes', () => {
    const doc = page(IMPORT_MAP);

    moveModuleLoadingAfterContent(doc);

    expect(doc.querySelector('script[type="importmap"]')?.innerHTML).toBe(
      '{"integrity":{"/a.js":"sha384-x"}}',
    );
  });
});

describe('removeModulePreloads', () => {
  it('drops only the links of the given files', () => {
    const doc = page(`${PRELOAD_A}${PRELOAD_SERVER}`);

    removeModulePreloads(doc, ['assets/server.js']);

    expect(doc.querySelector('head')?.innerHTML).toBe(PRELOAD_A);
  });
});

describe('appendJsonLd', () => {
  it('adds each block at the end of the body, with `<` escaped', () => {
    const doc = page('');

    appendJsonLd(doc, [{ name: '</script>' }, { id: 2 }]);

    expect(doc.querySelector('body')?.innerHTML).toBe(
      '<div id="root"><main>text</main></div>' +
        '<script type="application/ld+json">{"name":"\\u003c/script>"}</script>' +
        '<script type="application/ld+json">{"id":2}</script>',
    );
  });
});

const THEME_SCRIPT =
  '<script>document.documentElement.dataset.theme="dark"</script>';
const WINDOW_ENV =
  '<script type="application/json" id="window-env"><!--#include virtual="/window-env.json" --></script>';
const CONFIG_MANIFEST =
  '<script type="application/json" id="config-manifest"><!--#config errmsg="" --><!--#include virtual="/__ssi/config-manifest" --></script>';
const JSON_LD =
  '<script type="application/ld+json">{"@type":"Organization"}</script>';
const PAGE_STYLES = '<link rel="stylesheet" href="/assets/index.css">';
const MODULE_SCRIPT = '<script type="module" src="/assets/index.js"></script>';
const PAGE_IMPORT_MAP =
  '<script type="importmap">{"integrity":{"/assets/a.js":"sha384-x"}}</script>';

const HOME_HTML =
  '<!doctype html><html><head><meta charset="utf-8">' +
  '<title>Stake with Lido | Lido</title>' +
  '<meta name="description" content="Liquid staking">' +
  '<meta property="og:title" content="Stake">' +
  '<meta name="twitter:card" content="summary">' +
  '<meta name="viewport" content="width=device-width">' +
  '<link rel="canonical" href="https://stake.example/">' +
  '<link rel="modulepreload" href="/assets/a.js">' +
  `${PAGE_STYLES}${THEME_SCRIPT}${WINDOW_ENV}${CONFIG_MANIFEST}</head>` +
  '<body><div id="root"><main>Stake ETH</main></div>' +
  `${PAGE_IMPORT_MAP}${MODULE_SCRIPT}${JSON_LD}</body></html>`;

describe('notFoundPageHtml', () => {
  const doc = () => parseHtml(notFoundPageHtml(HOME_HTML));

  it('uses the not-found title and asks search engines not to index', () => {
    expect(doc().querySelector('title')?.text).toBe(NOT_FOUND_TITLE);
    expect(
      doc()
        .querySelectorAll('meta[name="robots"]')
        .map((tag) => tag.getAttribute('content')),
    ).toEqual(['noindex']);
  });

  it('drops page meta tags, canonical, JSON-LD and modulepreload links', () => {
    const page = doc();

    expect(page.querySelector('meta[name="description"]')).toBeNull();
    expect(page.querySelectorAll('meta[property^="og:"]')).toHaveLength(0);
    expect(page.querySelectorAll('meta[name^="twitter:"]')).toHaveLength(0);
    expect(page.querySelector('link[rel="canonical"]')).toBeNull();
    expect(page.querySelector('script[type="application/ld+json"]')).toBeNull();
    expect(page.querySelector('link[rel="modulepreload"]')).toBeNull();
  });

  it('keeps unrelated meta tags', () => {
    expect(doc().querySelector('meta[name="viewport"]')).not.toBeNull();
  });

  it('empties #root', () => {
    expect(doc().querySelector('#root')?.innerHTML).toBe('');
  });

  it('keeps scripts, the import map and stylesheets byte for byte', () => {
    const html = notFoundPageHtml(HOME_HTML);

    for (const element of [
      PAGE_IMPORT_MAP,
      THEME_SCRIPT,
      PAGE_STYLES,
      MODULE_SCRIPT,
      WINDOW_ENV,
      CONFIG_MANIFEST,
    ]) {
      expect(html).toContain(element);
    }
  });

  it('fails when the page has no title', () => {
    expect(() =>
      notFoundPageHtml(HOME_HTML.replace(/<title>.*<\/title>/, '')),
    ).toThrow('no <title> element');
  });

  it('fails when the page has no #root', () => {
    expect(() =>
      notFoundPageHtml(HOME_HTML.replace('id="root"', 'id="app"')),
    ).toThrow('no #root element');
  });

  it('fails when the page has no head', () => {
    expect(() => notFoundPageHtml('<html><body></body></html>')).toThrow(
      'no <head> element',
    );
  });
});
