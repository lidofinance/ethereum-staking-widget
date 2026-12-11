import { parse, type HTMLElement } from 'node-html-parser';

type FaqPageJsonLd = {
  '@context': 'https://schema.org';
  '@type': 'FAQPage';
  mainEntity: {
    '@type': 'Question';
    name: string;
    acceptedAnswer: { '@type': 'Answer'; text: string };
  }[];
};

const toPlainText = (text: string) => text.replace(/\s+/g, ' ').trim();

/** the FAQ prerendered into `#root` as structured data; undefined for a page without one */
export const faqPageJsonLd = (doc: HTMLElement): FaqPageJsonLd | undefined => {
  const items = doc.querySelectorAll('#root > section > ul > li');
  const mainEntity = items.flatMap((item) => {
    const heading = item.querySelector('h3');
    if (!heading) return [];
    // a copy without the question; structuredText keeps paragraphs apart
    const answer = parse(item.innerHTML.replace(heading.outerHTML, ''));
    return [
      {
        '@type': 'Question' as const,
        name: toPlainText(heading.text),
        acceptedAnswer: {
          '@type': 'Answer' as const,
          text: toPlainText(answer.structuredText),
        },
      },
    ];
  });
  if (mainEntity.length === 0) return undefined;
  return { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity };
};
