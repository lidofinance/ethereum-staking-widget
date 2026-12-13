import { NOT_FOUND_TITLE } from '../../shared/seo';
import { parseHtml } from './parse-html';

import type { HTMLElement } from 'node-html-parser';

const toJsonLdScript = (block: unknown) =>
  // `<` is escaped so the data can never close the script element
  `<script type="application/ld+json">${JSON.stringify(block).replace(/</g, '\\u003c')}</script>`;

/** each block as a `<script type="application/ld+json">` at the end of `<body>` */
export const appendJsonLd = (doc: HTMLElement, blocks: unknown[]) => {
  const body = requireElement(doc, 'body');
  body.insertAdjacentHTML('beforeend', blocks.map(toJsonLdScript).join(''));
};

/** drops the `modulepreload` links of chunks the browser never runs */
export const removeModulePreloads = (doc: HTMLElement, files: string[]) => {
  doc
    .querySelectorAll('link[rel="modulepreload"]')
    .filter((link) =>
      files.some((file) => link.getAttribute('href')?.endsWith(file)),
    )
    .forEach((link) => link.remove());
};

/**
 * Moves the import map, the module script and the `modulepreload` links
 * from `<head>` to the end of `<body>`, in their order: the page's text
 * then starts near the top of the document.
 */
export const moveModuleLoadingAfterContent = (doc: HTMLElement) => {
  const head = requireElement(doc, 'head');
  const body = requireElement(doc, 'body');
  const moduleTags = head
    .querySelectorAll('script, link')
    .filter((tag) =>
      tag.tagName === 'SCRIPT'
        ? ['importmap', 'module'].includes(tag.getAttribute('type') ?? '')
        : tag.getAttribute('rel') === 'modulepreload',
    );
  const html = moduleTags.map((tag) => tag.outerHTML).join('');
  moduleTags.forEach((tag) => tag.remove());
  body.insertAdjacentHTML('beforeend', html);
};

const isPageMetaTag = (tag: HTMLElement) => {
  const name = tag.getAttribute('name') ?? '';
  const property = tag.getAttribute('property') ?? '';
  return (
    name === 'description' ||
    name.startsWith('twitter:') ||
    property.startsWith('og:')
  );
};

/**
 * HTML of the page nginx serves with status 404, from the final home page
 * HTML: not-found title, `noindex`, no page meta, canonical, JSON-LD,
 * `modulepreload` links or `#root` text. Scripts, the import map and
 * stylesheets keep their bytes (CSP hashes, SRI).
 */
export const notFoundPageHtml = (homeHtml: string): string => {
  const doc = parseHtml(homeHtml);
  const head = requireElement(doc, 'head');
  const title = head.querySelector('title');
  if (!title) throw new Error('prerendered html: no <title> element');
  title.set_content(NOT_FOUND_TITLE);
  title.insertAdjacentHTML(
    'afterend',
    '<meta name="robots" content="noindex">',
  );
  head
    .querySelectorAll('meta')
    .filter(isPageMetaTag)
    .forEach((tag) => tag.remove());
  doc
    .querySelectorAll('link')
    .filter((link) =>
      ['canonical', 'modulepreload'].includes(link.getAttribute('rel') ?? ''),
    )
    .forEach((link) => link.remove());
  doc
    .querySelectorAll('script')
    .filter((script) => script.getAttribute('type') === 'application/ld+json')
    .forEach((script) => script.remove());
  const root = doc.querySelector('#root');
  if (!root) throw new Error('prerendered html: no #root element');
  root.set_content('');
  return doc.toString();
};

const requireElement = (doc: HTMLElement, tag: 'head' | 'body') => {
  const element = doc.querySelector(tag);
  if (!element) throw new Error(`prerendered html: no <${tag}> element`);
  return element;
};
