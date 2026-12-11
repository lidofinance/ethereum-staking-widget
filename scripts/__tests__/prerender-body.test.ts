import { describe, expect, it } from 'vitest';

import { DATA_UNAVAILABLE } from 'consts/text';

import { FAQ_PATHS, renderBodyHtml } from '../prerender-body';
import { faqPageJsonLd } from '../vite/faq-json-ld';
import { parseHtml } from '../vite/parse-html';

const PAGE_TEXT = { heading: 'Page heading', description: 'Page description' };

describe('renderBodyHtml', () => {
  it.each(FAQ_PATHS)(
    '%s has every question with a complete answer',
    async (path) => {
      const html = await renderBodyHtml(path, PAGE_TEXT);
      const questions = faqPageJsonLd(
        parseHtml(`<div id="root">${html}</div>`),
      )?.mainEntity;

      expect(questions?.length).toBeGreaterThan(0);
      for (const question of questions ?? []) {
        expect(question.name).not.toBe('');
        expect(question.acceptedAnswer.text).not.toBe('');
        expect(question.acceptedAnswer.text).not.toContain(DATA_UNAVAILABLE);
      }
    },
  );

  it('has the heading and the description, without a FAQ where the page has none', async () => {
    const html = await renderBodyHtml('/swap', PAGE_TEXT);

    expect(html).toContain('<h1>Page heading</h1>');
    expect(html).toContain('<p>Page description</p>');
    expect(html).toMatch(/^<main[ >]/);
    expect(html).not.toContain('<h3>');
  });
});
