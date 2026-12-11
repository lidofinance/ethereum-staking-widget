import type { FC } from 'react';

import { LEND_URL } from 'consts/external-links';

import {
  MobileTabExternalLink,
  MobileTabIcon,
  NavDivider,
  NavExternalLink,
  NavExternalLinkIcon,
  NavLink,
  NewBadge,
} from './styles';

const LEND_LABEL = 'Lend';

// external link, never active
export const LendNavLink: FC = () => (
  <>
    <NavDivider aria-hidden />
    <NavExternalLink
      href={LEND_URL}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="lendNavLink"
    >
      <NavLink $active={false}>
        <NewBadge>NEW</NewBadge>
        <span>{LEND_LABEL}</span>
        <NavExternalLinkIcon />
      </NavLink>
    </NavExternalLink>
  </>
);

// the NEW badge takes the icon slot of the other tabs
export const MobileLendTab: FC = () => (
  <MobileTabExternalLink
    href={LEND_URL}
    target="_blank"
    rel="noopener noreferrer"
    data-testid="lendNavLink"
  >
    <MobileTabIcon>
      <NewBadge>NEW</NewBadge>
    </MobileTabIcon>
    <span>
      {LEND_LABEL}
      <NavExternalLinkIcon />
    </span>
  </MobileTabExternalLink>
);
