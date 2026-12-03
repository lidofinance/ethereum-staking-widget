import { type FC, useEffect, useMemo, useState, Fragment } from 'react';
import { useRouter } from 'next/router';

import { Stake, ChartColumnIncreasing } from '@lidofinance/lido-ui';

import {
  HOME_PATH,
  STAKE_SECTION_PATH,
  SWAP_PATH,
  PORTFOLIO_PATH,
} from 'consts/urls';

import { useConfig } from 'config';
import { useRouterPath } from 'shared/hooks/use-router-path';
import { NavIconEarn } from 'assets/earn';
import { ReactComponent as NavIconSwap } from 'assets/icons/nav-icon-swap.svg';

import { LendNavLink } from './lend-nav-link';
import { SubNavigation } from './sub-navigation';

import { MobileNavigationBar } from './mobile-navigation-bar';
import { NavigationLink } from './navigation-link';
import { Nav } from './styles';

import {
  filterAvailableRoutes,
  flattenSingleSection,
  sanitizePath,
  isRouteActive,
} from './utils';
import type { PageRoute } from './types';

const routes: PageRoute[] = [
  // staking's pages are reached from its root: no menu of them
  {
    name: 'Stake',
    path: HOME_PATH,
    rootActivePath: STAKE_SECTION_PATH,
    icon: <Stake data-testid="navStake" />,
  },
  {
    name: 'Earn',
    path: '/earn',
    icon: <NavIconEarn data-testid="navEarn" />,
  },
  {
    name: 'Swap',
    path: SWAP_PATH,
    icon: <NavIconSwap data-testid="navSwap" />,
  },
  {
    name: 'Portfolio',
    path: PORTFOLIO_PATH,
    standalone: true,
    icon: <ChartColumnIncreasing data-testid="navPortfolio" />,
  },
];

// Layout remounts per page; after the first ready router a remount must not hide the navigation again
let wasRouterReady = false;

const useNavigation = () => {
  const pathname = useRouterPath();
  const { externalConfig } = useConfig();

  const availableRoutes = useMemo(
    () => flattenSingleSection(filterAvailableRoutes(routes, externalConfig)),
    [externalConfig],
  );

  const pathnameWithoutQuery = sanitizePath(pathname);
  // URL product params are read only once the router is ready;
  // set in an effect, so the first client render matches the server one
  const { isReady } = useRouter();
  const [isPending, setIsPending] = useState(() => !wasRouterReady);
  useEffect(() => {
    if (isReady) wasRouterReady = true;
    setIsPending(!isReady);
  }, [isReady]);

  const { lend } = externalConfig.products;
  return {
    availableRoutes,
    pathnameWithoutQuery,
    isPending,
    // shown whatever the number of products with pages
    lend: lend.disabled ? null : { showNew: lend.showNew },
  };
};

export const MobileNavigation: FC = () => {
  const { availableRoutes, pathnameWithoutQuery, isPending, lend } =
    useNavigation();

  return (
    <MobileNavigationBar
      routes={availableRoutes}
      currentPath={pathnameWithoutQuery}
      isPending={isPending}
      lend={lend}
    />
  );
};

export const Navigation: FC = () => {
  const { availableRoutes, pathnameWithoutQuery, isPending, lend } =
    useNavigation();

  return (
    <Nav $isPending={isPending}>
      {availableRoutes.map((route) => {
        const isActive = isRouteActive(route, pathnameWithoutQuery);

        return (
          <Fragment key={route.path ?? route.name}>
            {'subRoutes' in route ? (
              <SubNavigation
                route={route}
                isActive={isActive}
                currentPath={pathnameWithoutQuery}
              />
            ) : (
              <NavigationLink route={route} isActive={isActive} />
            )}
          </Fragment>
        );
      })}
      {lend && <LendNavLink showNew={lend.showNew} />}
    </Nav>
  );
};
