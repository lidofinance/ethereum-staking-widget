import { useId, type ReactNode } from 'react';
import { Stack } from '@lidofinance/lido-app-ui';

import { faqElementId, useFaqList } from './faq-list';
import { useIsHiddenFaqText } from './hidden-faq-text';
import { Item } from './styles';

import type { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';

type FaqItemProps = {
  /** what `?faq=<id>` opens; keep stable, links outside the app use it */
  id?: string;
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
  const ownId = useId();
  const itemId = id ?? ownId;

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
      id={id && faqElementId(id)}
      title={title}
      expanded={openId === itemId}
      onExpandedChange={(expanded) => toggle(itemId, expanded, openEvent)}
      dataTestId={dataTestId ? { root: dataTestId } : undefined}
    >
      <Stack gap={12}>{children}</Stack>
    </Item>
  );
};
