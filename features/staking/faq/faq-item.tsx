import type { ReactNode } from 'react';

import type { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';

import { faqItemElementId, useFaqState } from './faq';
import { useIsScreenReaderSsrFaq } from './screen-reader-ssr-faq';
import { Item } from './styles';

type FaqItemProps = {
  /** `?faq=<id>` opens it; keep stable, links outside the app use it */
  id: string;
  title: string;
  /** tracked on the first expand by the user */
  openEvent?: MATOMO_CLICK_EVENTS_TYPES;
  children: ReactNode;
};

/** one question of the `Faq` around it */
export const FaqItem = ({ id, title, openEvent, children }: FaqItemProps) => {
  const { entry, toggle } = useFaqState();
  const isScreenReaderSsr = useIsScreenReaderSsrFaq();
  if (isScreenReaderSsr) {
    return (
      <li>
        <h3>{title}</h3>
        {children}
      </li>
    );
  }
  return (
    <Item
      id={faqItemElementId(id)}
      title={title}
      expanded={entry === id}
      onExpandedChange={(expanded) => toggle(id, expanded, openEvent)}
    >
      {children}
    </Item>
  );
};
