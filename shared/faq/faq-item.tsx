import { Accordion, Stack } from '@lidofinance/lido-app-ui';

import { faqElementId, useFaqList } from './faq-list';
import { useIsHiddenFaqText } from './hidden-faq-text';
import styles from './faq.module.css';

import type { ReactNode } from 'react';
import type { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';

type FaqItemProps = {
  /** what `?faq=<id>` opens; keep stable, links outside the app use it */
  id: string;
  title: ReactNode;
  /** tracked on the first expand by the user */
  openEvent?: MATOMO_CLICK_EVENTS_TYPES;
  dataTestId?: string;
  children: ReactNode;
};

/** one question of the `FaqList` around it */
export const FaqItem = ({
  id,
  title,
  openEvent,
  dataTestId,
  children,
}: FaqItemProps) => {
  const { openId, toggle } = useFaqList();
  const isHiddenText = useIsHiddenFaqText();

  if (isHiddenText) {
    return (
      <li>
        <h3>{title}</h3>
        {children}
      </li>
    );
  }
  return (
    <Accordion
      className={styles.item}
      id={faqElementId(id)}
      title={title}
      expanded={openId === id}
      onExpandedChange={(expanded) => toggle(id, expanded, openEvent)}
      dataTestId={{
        root: dataTestId ?? `faq-${id}`,
        header: 'faqQuestion',
        content: 'faqAnswer',
      }}
    >
      <Stack gap={12}>{children}</Stack>
    </Accordion>
  );
};
