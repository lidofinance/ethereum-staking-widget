import { describe, expect, it } from 'vitest';

import { faqPageJsonLd } from '../faq-json-ld';
import { parseHtml } from '../parse-html';

const page = (root: string) =>
  parseHtml(
    `<html><head></head><body><div id="root"><main><h1>Page</h1>${root}</main></div></body></html>`,
  );

describe('faqPageJsonLd', () => {
  it('lists every question with its answer as plain text', () => {
    const jsonLd = faqPageJsonLd(
      page(
        '<section><h2>Frequently asked questions</h2><ul>' +
          '<li><h3>What is  Lido?</h3><p>A protocol.</p><p>See <a href="/x">docs</a>.</p></li>' +
          '<li><h3>Is there a fee?</h3><div><p>Yes, 10%.</p><ul><li>split one</li><li>split two</li></ul></div></li>' +
          '</ul></section>',
      ),
    );

    expect(jsonLd).toEqual({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'What is Lido?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'A protocol. See docs.',
          },
        },
        {
          '@type': 'Question',
          name: 'Is there a fee?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes, 10%. split one split two',
          },
        },
      ],
    });
  });

  it('is undefined for a page without a prerendered FAQ', () => {
    expect(faqPageJsonLd(page(''))).toBeUndefined();
  });

  it('skips the items of a list nested in an answer', () => {
    const jsonLd = faqPageJsonLd(
      page(
        '<section><ul><li><h3>Q</h3><ul><li>nested</li></ul></li></ul></section>',
      ),
    );
    expect(jsonLd?.mainEntity).toHaveLength(1);
  });
});
