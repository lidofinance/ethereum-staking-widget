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

/** Lend's place in the nav, while `products.lend` is on */
export type LendLink = {
  /** the NEW badge */
  showNew: boolean;
};

// external link, never active
export const LendNavLink: FC<LendLink> = ({ showNew }) => (
  <>
    <NavDivider aria-hidden />
    <NavExternalLink
      href={LEND_URL}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="lendNavLink"
    >
      <NavLink $active={false}>
        {showNew && <NewBadge>NEW</NewBadge>}
        <span>{LEND_LABEL}</span>
        <NavExternalLinkIcon />
      </NavLink>
    </NavExternalLink>
  </>
);

// the NEW badge, or the external link icon, takes the icon slot of the other tabs
export const MobileLendTab: FC<LendLink> = ({ showNew }) => (
  <MobileTabExternalLink
    href={LEND_URL}
    target="_blank"
    rel="noopener noreferrer"
    data-testid="lendNavLink"
  >
    <MobileTabIcon>
      {showNew ? <NewBadge>NEW</NewBadge> : <NavExternalLinkIcon />}
    </MobileTabIcon>
    <span>
      {LEND_LABEL}
      {showNew && <NavExternalLinkIcon />}
    </span>
  </MobileTabExternalLink>
);
