import { FaqParamContext, type FaqParamState } from './faq-list';
import { HiddenFaqText } from './hidden-faq-text';

import type { ReactNode } from 'react';

const NO_LINKED_ITEM: FaqParamState = {
  linkedId: undefined,
  onOpenChange: () => {},
};

type StaticFaqTextProps = { children: ReactNode };

/** a page's questions as plain text outside the app: no drawer, no URL state */
export const StaticFaqText = ({ children }: StaticFaqTextProps) => (
  <FaqParamContext.Provider value={NO_LINKED_ITEM}>
    <HiddenFaqText>{children}</HiddenFaqText>
  </FaqParamContext.Provider>
);
