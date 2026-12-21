import { useRef, useState, type KeyboardEvent } from 'react';
import {
  HeaderNav,
  NavLink,
  Popover,
  SidebarGroup,
  SidebarItem,
  Tag,
} from '@lidofinance/lido-app-ui';

import { useConfig } from 'config';
import {
  EARN_PATH,
  HOME_PATH,
  LEND_PATH,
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
  { name: 'Lend', path: LEND_PATH, testId: 'navLend' },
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

const useNavItems = () => {
  const pathname = sanitizePath(useRouterPath());
  const { externalConfig } = useConfig();
  const { lend } = externalConfig.products;
  return filterAvailableRoutes(ROUTES, externalConfig).map(
    (route): NavItem => ({
      name: route.name,
      href: route.path,
      isActive: isRouteActive(route, pathname),
      testId: route.testId,
      // the manifest marks Lend as new
      isNew: route.path === LEND_PATH && lend.showNew,
    }),
  );
};

const NewTag = () => (
  <Tag variant="error" aria-label="new" dataTestId={{ root: 'navNewBadge' }}>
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
        dataTestId={{ root: 'navMorePopover' }}
      >
        <MoreLinks />
      </Popover>
    </>
  );
};

/** the header's links */
export const Navigation = () => {
  const items = useNavItems();
  return (
    <HeaderNav>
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
  const items = useNavItems();
  return (
    // one group: the sidebar's own gap is between groups
    <SidebarGroup>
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
    </SidebarGroup>
  );
};
