import { EARN_FAQ_TEST_IDS } from 'features/earn/shared/faq';
import { FaqDrawer, FaqItem, FaqList } from 'shared/faq';

import { EARN_LIST_FAQ } from './faq-items';

export const VaultsListFaqDrawer = () => (
  <FaqDrawer dataTestId={EARN_FAQ_TEST_IDS}>
    <FaqList defaultOpenId={EARN_LIST_FAQ[0].id}>
      {EARN_LIST_FAQ.map(({ id, question, answer }) => (
        <FaqItem
          key={id}
          id={id}
          title={question}
          dataTestId={`earn-faq-${id}`}
        >
          {answer}
        </FaqItem>
      ))}
    </FaqList>
  </FaqDrawer>
);
