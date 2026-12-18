import type { ComponentType } from 'react';

import type { LendPageId, PUBLISHED_LEND_PAGES } from './routing/pages';

type Screens = Partial<Record<LendPageId, ComponentType>> &
  Record<(typeof PUBLISHED_LEND_PAGES)[number], ComponentType>;

export const lendScreens: Screens = {};
