import { LocalLink } from 'shared/components/local-link';
import styled, { css } from 'styled-components';
import { devicesHeaderMedia } from 'styles/global';
import { NAV_Z_INDEX } from 'styles/constants';
import { ReactComponent as ExternalLinkIcon } from 'assets/icons/external-link-icon.svg';

// narrow desktops: tighter gaps, so all links and the wallet fit in one row
const NAV_COMPACT_MAX_WIDTH = 1100;

const desktopCss = css`
  margin: 0 ${({ theme }) => theme.spaceMap.xxl}px 0 var(--nav-desktop-gutter-x);
  display: flex;
  gap: ${({ theme }) => theme.spaceMap.xxl}px;

  svg {
    margin-right: 10px;
  }

  @media screen and (max-width: ${NAV_COMPACT_MAX_WIDTH}px) {
    margin: 0 ${({ theme }) => theme.spaceMap.md}px 0
      ${({ theme }) => theme.spaceMap.xl}px;
    gap: ${({ theme }) => theme.spaceMap.lg}px;

    svg {
      margin-right: 6px;
    }
  }
`;

// hidden until the router reads the URL product params, so hidden products do not flash
const pendingCss = css<{ $isPending?: boolean }>`
  visibility: ${({ $isPending }) => ($isPending ? 'hidden' : 'visible')};
`;

export const Nav = styled.nav<{ $isPending?: boolean }>`
  ${desktopCss}
  ${pendingCss}
  // mobile layout uses MobileNavigationBar instead
  @media ${devicesHeaderMedia.mobile} {
    display: none;
  }
  z-index: ${NAV_Z_INDEX};
`;

const newBadgeBoxCss = css`
  padding: ${({ theme }) => theme.spaceMap.xs}px;
  font-weight: 700;
  background-color: var(--lido-color-error);
  color: #ffffff;
  border-radius: ${({ theme }) => theme.borderRadiusesMap.xs}px;
`;

// NEW badge placed before a label
export const NewBadge = styled.span`
  ${newBadgeBoxCss}
  line-height: 1;
`;

// Not wrapping <a> inside <a> in IPFS mode
// Also avoid problems with migrate to Next v13
// see: https://nextjs.org/docs/app/building-your-application/upgrading/app-router-migration#link-component
export const NavLink = styled.span<{ $active: boolean }>`
  cursor: pointer;
  position: relative;
  color: color-mix(in srgb, var(--lido-color-secondary) 80%, transparent);
  font-size: ${({ theme }) => theme.fontSizesMap.xxxs}px;
  line-height: 1.7em;
  font-weight: 700;
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  text-decoration: none !important;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  user-select: none;

  & > svg {
    opacity: ${(props) => (props.$active ? 1 : 0.8)};
    color: var(--lido-color-secondary);
    fill: var(--lido-color-secondary);
  }

  &:hover {
    color: var(--lido-color-secondary);
    & > svg {
      opacity: 1;
    }
  }

  ${({ $active }) =>
    $active &&
    css`
      color: var(--lido-color-secondary);
      svg {
        opacity: 1;
        color: var(--lido-color-primary);
        fill: var(--lido-color-primary);
      }
    `}
`;

/**
 * Lend link styles
 */

export const NavDivider = styled.span`
  align-self: center;
  width: 1px;
  height: 20px;
  background: var(--lido-color-border);
`;

export const NavExternalLink = styled.a`
  display: flex;
  text-decoration: none;

  ${NewBadge} {
    margin-right: ${({ theme }) => theme.spaceMap.sm}px;
  }
`;

export const NavExternalLinkIcon = styled(ExternalLinkIcon).attrs({
  'aria-hidden': true,
})`
  // overrides the nav-wide svg margin
  && {
    flex-shrink: 0;
    width: 10px;
    height: 10px;
    margin: 0 0 0 ${({ theme }) => theme.spaceMap.xs}px;
  }

  path {
    fill: currentColor;
  }
`;

/**
 * Mobile Navigation styles
 */

export const MobileNav = styled.nav<{ $isPending?: boolean }>`
  ${pendingCss}
  display: none;
  @media ${devicesHeaderMedia.mobile} {
    display: block;
  }

  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: ${NAV_Z_INDEX};
  padding-bottom: var(--nav-mobile-bottom-inset);

  background: var(--lido-color-foreground);
  // separates the bar from the content, follows the rounded top corners
  border: 1px solid var(--lido-color-border);
  border-bottom: none;
  border-radius: 24px 24px 0 0;
  box-shadow: ${({ theme }) => theme.boxShadows.md} rgba(0, 10, 61, 0.16);

  // continues the bar below the screen edge: mobile browsers reposition fixed
  // elements late while the toolbar hides, which would show content underneath
  &::after {
    content: '';
    position: absolute;
    top: 100%;
    left: -1px;
    right: -1px;
    height: 100px;
    background: var(--lido-color-foreground);
    border: 1px solid var(--lido-color-border);
    border-top: none;
    border-bottom: none;
  }
`;

const mobileNavFocusCss = css`
  -webkit-tap-highlight-color: transparent;
  outline: none;

  &:focus-visible {
    outline: 2px solid var(--lido-color-primary);
  }
`;

export const MobileTabs = styled.div<{ $count: number }>`
  display: grid;
  grid-template-columns: repeat(${({ $count }) => $count}, 1fr);
  padding: 6px 8px;
`;

export const MobileTabIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 30px;
  border-radius: 15px;
  transition: background-color ${({ theme }) => theme.duration.fast} ease;

  svg {
    width: 24px;
    height: 24px;
    fill: currentColor;
  }
`;

const mobileTabCss = css`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 48px;
  border-radius: ${({ theme }) => theme.borderRadiusesMap.md}px;

  font-size: ${({ theme }) => theme.fontSizesMap.xxs}px;
  font-weight: 600;
  line-height: 1.2;

  &,
  &:visited,
  &:hover {
    color: var(--lido-color-textSecondary);
  }

  &[aria-current='page'] {
    color: var(--lido-color-text);

    ${MobileTabIcon} {
      color: var(--lido-color-primary);
    }
  }

  // press feedback instead of the default tap highlight
  &:active ${MobileTabIcon} {
    background: color-mix(in srgb, var(--lido-color-primary) 10%, transparent);
  }

  ${mobileNavFocusCss}
`;

export const MobileTabLink = styled(LocalLink)`
  ${mobileTabCss}
`;

export const MobileTabExternalLink = styled.a`
  ${mobileTabCss}
  text-decoration: none;

  & > span {
    display: inline-flex;
    align-items: center;
  }
`;
