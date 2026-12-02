import type { ReactNode } from 'react';

import type { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';

export type FaqEntry = {
  /** `?faq=<id>` opens it; keep stable, links outside the app use it */
  id: string;
  title: string;
  content: ReactNode;
  /** tracked on the first expand by the user */
  openEvent?: MATOMO_CLICK_EVENTS_TYPES;
};
