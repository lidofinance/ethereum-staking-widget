import {
  isRouteDisabled,
  type RouteConfig,
} from 'config/external-config/disabled-path';
import { getPathWithoutFirstSlash } from 'consts/urls';

import type { PageRoute } from './types';

/**
 * Recursively filters the available routes: drops routes whose feature is off
 * and sections whose subRoutes are all off.
 * @param routes The array of route declarations to filter.
 * @param config The external configuration whose features decide availability.
 */
export const filterAvailableRoutes = (
  routes: PageRoute[],
  config: RouteConfig,
): PageRoute[] =>
  routes
    .flatMap((route): PageRoute[] => {
      if (!route.subRoutes) return [route];
      const filteredSubRoutes = filterAvailableRoutes(route.subRoutes, config);
      // drops a section whose subRoutes are all disabled
      if (filteredSubRoutes.length === 0) return [];
      return [{ ...route, subRoutes: filteredSubRoutes }];
    })
    .filter((route) => !route.path || !isRouteDisabled(route.path, config));

// the only section left (e.g. stake-only integrations) is shown as a flat list of its pages
export const flattenSingleSection = (routes: PageRoute[]): PageRoute[] => {
  const sections = routes.filter((route) => !route.standalone);
  const [section] = sections;

  if (sections.length !== 1 || !section.subRoutes) return routes;

  return [...section.subRoutes, ...routes.filter((route) => route.standalone)];
};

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
  if ('path' in route && route.path) {
    // the link path, and `rootActivePath` for pages under another root
    const isActivePath = (path: string) => {
      const routePath = sanitizePath(path);
      return (
        sanitizedPathName === getPathWithoutFirstSlash(routePath) ||
        (routePath.length > 1 && sanitizedPathName.startsWith(routePath))
      );
    };
    if (isActivePath(route.path)) return true;
    if (route.rootActivePath && isActivePath(route.rootActivePath)) return true;
  }
  if (Array.isArray(route.subRoutes)) {
    return route.subRoutes.some((subRoute) =>
      isRouteActive(subRoute, pathName),
    );
  }
  return false;
};
