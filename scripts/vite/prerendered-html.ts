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

const requireElement = (doc: HTMLElement, tag: 'head' | 'body') => {
  const element = doc.querySelector(tag);
  if (!element) throw new Error(`prerendered html: no <${tag}> element`);
  return element;
};
