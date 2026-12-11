import { describe, expect, it } from 'vitest';

import { DATA_UNAVAILABLE } from 'consts/text';

import { FAQ_PATHS, renderFaqHtml } from '../prerender-faq';
import { faqPageJsonLd } from '../vite/faq-json-ld';
import { parseHtml } from '../vite/parse-html';

describe('renderFaqHtml', () => {
  it.each(FAQ_PATHS)(
    '%s has every question with a complete answer',
    async (path) => {
      const html = await renderFaqHtml(path);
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

  it('is empty for a page without a FAQ', async () => {
    expect(await renderFaqHtml('/swap')).toBe('');
  });
});
