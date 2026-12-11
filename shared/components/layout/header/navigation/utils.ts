import {
  isRouteDisabled,
  type RouteConfig,
} from 'config/external-config/disabled-path';
import { getPathWithoutFirstSlash } from 'consts/urls';

import type { PageRoute } from './types';

/** the routes whose product is on */
export const filterAvailableRoutes = (
  routes: PageRoute[],
  config: RouteConfig,
): PageRoute[] =>
  routes.filter((route) => !isRouteDisabled(route.path, config));

/**
 * Sanitizes a URL path by removing query parameters and trailing slashes.
 * @param path The URL path to sanitize.
 * @returns The sanitized path without query parameters and trailing slashes.
 */
export const sanitizePath = (path: string) => {
  let sanitizedPath = path.split('?')[0];
  if (sanitizedPath[sanitizedPath.length - 1] === '/') {
    sanitizedPath = sanitizedPath.slice(0, -1);
  }
  return sanitizedPath;
};

/**
 * Determines if a given route is active based on the current path name.
 * @param route The route to check.
 * @param pathName The current path name.
 * @returns True if the route is active, false otherwise.
 */
export const isRouteActive = (route: PageRoute, pathName: string): boolean => {
  const sanitizedPathName = sanitizePath(pathName);
  // the link path, and `rootActivePath` for pages under another root
  const isActivePath = (path: string) => {
    const routePath = sanitizePath(path);
    return (
      sanitizedPathName === getPathWithoutFirstSlash(routePath) ||
      (routePath.length > 1 && sanitizedPathName.startsWith(routePath))
    );
  };
  return (
    isActivePath(route.path) ||
    (!!route.rootActivePath && isActivePath(route.rootActivePath))
  );
};
