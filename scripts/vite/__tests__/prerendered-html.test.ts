import { describe, expect, it } from 'vitest';

import { parseHtml } from '../parse-html';
import {
  appendJsonLd,
  moveModuleLoadingAfterContent,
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
