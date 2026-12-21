import { forwardRef, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';

import { LidoAppUiProvider } from 'providers/lido-app-ui-provider';

import { FaqDrawer, FaqItem, FaqLink, FaqList } from '..';

// the library Drawer renders nothing on the server; open, it renders here
vi.mock('@lidofinance/lido-app-ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@lidofinance/lido-app-ui')>()),
  Drawer: forwardRef<HTMLDivElement, { open: boolean; children: ReactNode }>(
    ({ open, children }, ref) =>
      open ? (
        <div ref={ref} data-testid="drawer">
          {children}
        </div>
      ) : null,
  ),
}));

const render = (search: string) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/${search}`]}>
      <FaqDrawer dataTestId={{ button: 'faq-button' }}>
        <FaqList defaultOpenId="first" dataTestId="faq-list">
          <FaqItem id="first" title="First?" dataTestId="faq-first">
            First answer
          </FaqItem>
          <FaqItem id="second" title="Second?">
            Second answer
          </FaqItem>
        </FaqList>
      </FaqDrawer>
    </MemoryRouter>,
  );

// titles of the expanded items
const openTitles = (html: string) =>
  [
    ...html.matchAll(
      /aria-expanded="true" aria-controls="[^"]*"[^>]*><span[^>]*>([^<]*)/g,
    ),
  ].map(([, title]) => title);

describe('FaqDrawer', () => {
  it('closed: the questions as hidden text, without test ids', () => {
    const html = render('');
    expect(html).not.toContain('data-testid="drawer"');
    expect(html).toContain('<li><h3>First?</h3>');
    expect(html).not.toContain('faq-first');
    expect(html).not.toContain('faq-list');
  });

  it('open on ?faq: the default item, no hidden copy', () => {
    const html = render('?faq');
    expect(html).toContain('data-testid="faq-list"');
    expect(html).not.toContain('<li><h3>');
    expect(openTitles(html)).toEqual(['First?']);
    expect(html).toContain('id="faq-first"');
  });

  it('open on ?faq=<id>: that item instead of the default', () => {
    const html = render('?faq=second');
    expect(openTitles(html)).toEqual(['Second?']);
  });
});

describe('FaqLink', () => {
  it('on its page: a button that opens the item in place', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <FaqLink entry="first">FAQ</FaqLink>
      </MemoryRouter>,
    );
    expect(html).toContain('<button');
    expect(html).not.toContain('href');
  });

  it('from another page: a link to that page with the item', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <LidoAppUiProvider>
          <FaqLink entry="risks" pagePath="/earn/dvv/withdraw">
            FAQ
          </FaqLink>
        </LidoAppUiProvider>
      </MemoryRouter>,
    );
    expect(html).toContain('href="/earn/dvv/withdraw?faq=risks"');
  });
});
