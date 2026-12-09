import { Stack } from '@lidofinance/lido-app-ui';

import { faqElementId, useFaqList } from './faq-list';
import { useIsHiddenFaqText } from './hidden-faq-text';
import { Item } from './styles';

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
    <Item
      id={faqElementId(id)}
      title={title}
      expanded={openId === id}
      onExpandedChange={(expanded) => toggle(id, expanded, openEvent)}
      dataTestId={dataTestId ? { root: dataTestId } : undefined}
    >
      <Stack gap={12}>{children}</Stack>
    </Item>
  );
};
