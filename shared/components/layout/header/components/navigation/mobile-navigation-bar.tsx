import { useEffect, useState, type FC } from 'react';
import invariant from 'tiny-invariant';

import {
  NAV_MOBILE_COLLAPSED_HEIGHT,
  NAV_MOBILE_HEIGHT,
} from 'styles/constants';

import {
  MobileNav,
  MobileNavHeight,
  MobileTabIcon,
  MobileTabLink,
  MobileTabs,
  MobileTrack,
  MobileTrackClip,
  MobileTrackCollapse,
  MobileTrackLink,
  MobileTrackPill,
} from './styles';
import { MobileLendTab, type LendLink } from './lend-nav-link';
import { isRouteActive } from './utils';
import type { PageRoute } from './types';

type MobileNavigationBarProps = {
  routes: PageRoute[];
  currentPath: string;
  isPending?: boolean;
  /** Lend's link; none while it is off */
  lend?: LendLink | null;
};

// Layout remounts per page: a value starts from the last mount and animates to the new one.
// undefined means "no value": nothing to animate from, and the rendered value is kept.
const createRemountTransition = <T,>() => {
  let last: T | undefined;

  return function useRemountTransition(value: T | undefined) {
    const [rendered, setRendered] = useState(() => last ?? value);

    useEffect(() => {
      last = value;
      if (value === undefined) return;
      const frame = requestAnimationFrame(() => setRendered(value));
      return () => cancelAnimationFrame(frame);
    }, [value]);

    return rendered;
  };
};

const useTrackExpanded = createRemountTransition<boolean>();
const usePillIndex = createRemountTransition<number>();

const ariaCurrent = (isActive: boolean) => (isActive ? 'page' : undefined);

export const MobileNavigationBar: FC<MobileNavigationBarProps> = ({
  routes,
  currentPath,
  isPending,
  lend,
}) => {
  const sectionRoute = routes.find((route) => route.subRoutes);
  const isSectionActive =
    !!sectionRoute && isRouteActive(sectionRoute, currentPath);
  const isTrackExpanded = useTrackExpanded(isSectionActive) === true;
  const activeIndex = sectionRoute?.subRoutes?.findIndex((subRoute) =>
    isRouteActive(subRoute, currentPath),
  );
  // keeps the pill in place while the track collapses
  const pillIndex = usePillIndex(
    activeIndex !== undefined && activeIndex >= 0 ? activeIndex : undefined,
  );

  return (
    <>
      <MobileNavHeight
        $height={
          isTrackExpanded ? NAV_MOBILE_HEIGHT : NAV_MOBILE_COLLAPSED_HEIGHT
        }
      />
      <MobileNav aria-label="Main" $isPending={isPending}>
        {sectionRoute?.subRoutes && (
          <MobileTrackCollapse
            $expanded={isTrackExpanded}
            aria-hidden={!isSectionActive}
          >
            <MobileTrackClip>
              <MobileTrack
                role="group"
                aria-label={sectionRoute.name}
                $count={sectionRoute.subRoutes.length}
              >
                <MobileTrackPill
                  $count={sectionRoute.subRoutes.length}
                  $index={pillIndex}
                />
                {sectionRoute.subRoutes.map((subRoute) => {
                  invariant(subRoute.path, 'SubRoute requires a path');
                  return (
                    <MobileTrackLink
                      key={subRoute.path}
                      href={subRoute.path}
                      aria-current={ariaCurrent(
                        isRouteActive(subRoute, currentPath),
                      )}
                      tabIndex={isSectionActive ? undefined : -1}
                    >
                      {subRoute.name}
                    </MobileTrackLink>
                  );
                })}
              </MobileTrack>
            </MobileTrackClip>
          </MobileTrackCollapse>
        )}
        <MobileTabs $count={routes.length + (lend ? 1 : 0)}>
          {routes.map((route) => {
            const href = route.path ?? route.subRoutes?.[0]?.path;
            invariant(href, 'Route requires a path or a sub-route');
            return (
              <MobileTabLink
                key={href}
                href={href}
                aria-current={ariaCurrent(isRouteActive(route, currentPath))}
                $showNew={route.showNew}
              >
                <MobileTabIcon>{route.icon}</MobileTabIcon>
                <span>{route.name}</span>
              </MobileTabLink>
            );
          })}
          {lend && <MobileLendTab showNew={lend.showNew} />}
        </MobileTabs>
      </MobileNav>
    </>
  );
};
