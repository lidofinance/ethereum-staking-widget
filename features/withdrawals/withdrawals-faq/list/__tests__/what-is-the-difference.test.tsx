import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { PARTNER_FEE_PCT } from 'modules/dexes/cowswap/consts';

vi.mock('shared/components/accordion-navigatable', () => ({
  AccordionNavigatable: ({ children }: { children: ReactNode }) => (
    <section>{children}</section>
  ),
}));

import { WhatIsTheDifference } from '../what-is-the-difference';

describe('WhatIsTheDifference', () => {
  it('states the swap fee from the constant', () => {
    const html = renderToStaticMarkup(<WhatIsTheDifference />).replace(
      /<!-- -->/g,
      '',
    );

    expect(html).toContain(
      `<li>${PARTNER_FEE_PCT}% Lido fee, plus network costs</li>`,
    );
  });
});
