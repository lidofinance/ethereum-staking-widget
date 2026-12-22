import type { ComponentType } from 'react';

import { parseLendPath } from './routing';
import { lendScreens } from './screens';

// what the router needs to tell a Lend page from a 404
export const getLendScreen = (pathname: string): ComponentType | undefined => {
  const page = parseLendPath(pathname);
  return page && lendScreens[page];
};
