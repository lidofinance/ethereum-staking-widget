import type { FC } from 'react';

import { MobileNav, MobileTabIcon, MobileTabLink, MobileTabs } from './styles';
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

const ariaCurrent = (isActive: boolean) => (isActive ? 'page' : undefined);

export const MobileNavigationBar: FC<MobileNavigationBarProps> = ({
  routes,
  currentPath,
  isPending,
  lend,
}) => (
  <MobileNav aria-label="Main" $isPending={isPending}>
    <MobileTabs $count={routes.length + (lend ? 1 : 0)}>
      {routes.map((route) => (
        <MobileTabLink
          key={route.path}
          href={route.path}
          aria-current={ariaCurrent(isRouteActive(route, currentPath))}
        >
          <MobileTabIcon>{route.icon}</MobileTabIcon>
          <span>{route.name}</span>
        </MobileTabLink>
      ))}
      {lend && <MobileLendTab showNew={lend.showNew} />}
    </MobileTabs>
  </MobileNav>
);
