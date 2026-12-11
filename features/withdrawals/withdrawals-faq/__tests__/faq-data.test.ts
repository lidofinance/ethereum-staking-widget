import { PARTNER_FEE_PCT } from 'modules/dexes/cowswap/consts';

import { WHAT_IS_THE_DIFFERENCE } from '../faq-data';

describe('WHAT_IS_THE_DIFFERENCE', () => {
  it('states the swap fee from the constant', () => {
    expect(WHAT_IS_THE_DIFFERENCE.answerHtml).toContain(
      `<li>${PARTNER_FEE_PCT}% Lido fee, plus network costs</li>`,
    );
  });
});
