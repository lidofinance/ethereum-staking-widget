import type { ComponentType } from 'react';

import type { LendPageId } from './routing/pages';

// a page without a screen is a 404
export const lendScreens: Partial<Record<LendPageId, ComponentType>> = {};
