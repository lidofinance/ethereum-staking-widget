import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useRouter } from 'next/router';
import {
  HeaderNav,
  NavLink,
  Popover,
  SidebarItem,
  Tag,
} from '@lidofinance/lido-app-ui';

import { useConfig } from 'config';
import { LEND_URL } from 'consts/external-links';
import {
  EARN_PATH,
  HOME_PATH,
  PORTFOLIO_PATH,
  STAKE_SECTION_PATH,
  SWAP_PATH,
} from 'consts/urls';
import { useRouterPath } from 'shared/hooks/use-router-path';

import { MoreLinks } from '../more-links';
import { filterAvailableRoutes, isRouteActive, sanitizePath } from './utils';

import type { PageRoute } from './types';

const ROUTES: PageRoute[] = [
  {
    name: 'Stake',
    path: HOME_PATH,
    rootActivePath: STAKE_SECTION_PATH,
    testId: 'navStake',
  },
  { name: 'Earn', path: EARN_PATH, testId: 'navEarn' },
  { name: 'Swap', path: SWAP_PATH, testId: 'navSwap' },
  { name: 'Portfolio', path: PORTFOLIO_PATH, testId: 'navPortfolio' },
];

type NavItem = {
  name: string;
  href: string;
  isActive: boolean;
  testId: string;
  isNew?: boolean;
};

// Layout remounts per page; after the first ready router a remount must not hide the navigation again
let wasRouterReady = false;

const useNavItems = () => {
  const pathname = sanitizePath(useRouterPath());
  const { externalConfig } = useConfig();
  // URL product params are read only once the router is ready;
  // set in an effect, so the first client render matches the server one
  const { isReady } = useRouter();
  const [isPending, setIsPending] = useState(() => !wasRouterReady);
  useEffect(() => {
    if (isReady) wasRouterReady = true;
    setIsPending(!isReady);
  }, [isReady]);

  const items: NavItem[] = filterAvailableRoutes(ROUTES, externalConfig).map(
    (route) => ({
      name: route.name,
      href: route.path,
      isActive: isRouteActive(route, pathname),
      testId: route.testId,
    }),
  );
  const { lend } = externalConfig.products;
  if (!lend.disabled) {
    // external, right after Earn
    const earnIndex = items.findIndex((item) => item.href === EARN_PATH);
    items.splice(earnIndex < 0 ? items.length : earnIndex + 1, 0, {
      name: 'Lend',
      href: LEND_URL,
      isActive: false,
      testId: 'lendNavLink',
      isNew: lend.showNew,
    });
  }
  return { items, isPending };
};

const NewTag = () => (
  <Tag variant="error" aria-label="new">
    NEW
  </Tag>
);

// NavLink has no button mode: a button role with its keys
const MoreMenu = () => {
  const [isOpen, setIsOpen] = useState(false);
  const anchorRef = useRef<HTMLAnchorElement>(null);
  const toggle = () => setIsOpen((open) => !open);
  const toggleOnKey = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    toggle();
  };

  return (
    <>
      <NavLink
        ref={anchorRef}
        role="button"
        tabIndex={0}
        chevron
        onClick={toggle}
        onKeyDown={toggleOnKey}
        dataTestId={{ root: 'navMore' }}
      >
        More
      </NavLink>
      <Popover
        open={isOpen}
        onClose={() => setIsOpen(false)}
        anchorRef={anchorRef}
        placement="bottom"
        align="start"
        width={180}
        aria-label="More"
      >
        <MoreLinks />
      </Popover>
    </>
  );
};

/** the header's links, hidden until the products in the URL are known */
export const Navigation = () => {
  const { items, isPending } = useNavItems();
  return (
    <HeaderNav style={isPending ? { visibility: 'hidden' } : undefined}>
      {items.map((item) => (
        <NavLink
          key={item.href}
          href={item.href}
          active={item.isActive}
          dataTestId={{ root: item.testId }}
        >
          {item.name} {item.isNew && <NewTag />}
        </NavLink>
      ))}
      <MoreMenu />
    </HeaderNav>
  );
};

/** the same links as sidebar items, for the mobile menu */
export const NavigationItems = () => {
  const { items } = useNavItems();
  return (
    <>
      {items.map((item) => (
        <SidebarItem
          key={item.href}
          href={item.href}
          active={item.isActive}
          trailing={item.isNew && <NewTag />}
          data-testid={item.testId}
        >
          {item.name}
        </SidebarItem>
      ))}
    </>
  );
};
