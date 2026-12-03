import { ArrowBottom } from '@lidofinance/lido-ui';
import { LocalLink } from 'shared/components/local-link';
import styled, { createGlobalStyle, css } from 'styled-components';
import { devicesHeaderMedia } from 'styles/global';
import { NAV_Z_INDEX } from 'styles/constants';
import { POPUP_MENU_Z_INDEX, PopupStyled, popupItemActiveBg } from '../popup';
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

const newBadgeCss = css`
  span::after {
    content: 'NEW';
    display: inline;
    margin-left: ${({ theme }) => theme.spaceMap.sm}px;
    ${newBadgeBoxCss}
  }
`;

// standalone NEW badge placed before a label
export const NewBadge = styled.span`
  ${newBadgeBoxCss}
  line-height: 1;
`;

// Not wrapping <a> inside <a> in IPFS mode
// Also avoid problems with migrate to Next v13
// see: https://nextjs.org/docs/app/building-your-application/upgrading/app-router-migration#link-component
export const NavLink = styled.span<{ $active: boolean; $showNew?: boolean }>`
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

  ${({ $showNew }) => $showNew && newBadgeCss}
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
 * Nested Navigation styles
 */

export const NavigationDropDownButton = styled.div`
  z-index: ${POPUP_MENU_Z_INDEX + 1};
  position: relative;
`;

// above the press backdrop so a press on STAKE reaches the trigger itself
export const NavigationDropDownTrigger = styled(LocalLink)`
  position: relative;
  z-index: ${POPUP_MENU_Z_INDEX};
`;

export const NavigationDropDownIcon = styled.span`
  display: flex;
  flex-shrink: 0;
  color: var(--lido-color-textSecondary);

  // overrides the nav-wide svg margin
  && svg {
    width: 20px;
    height: 20px;
    margin: 0;
    fill: currentColor;
  }
`;

export const NavigationDropDownLink = styled(LocalLink)<{ $active: boolean }>`
  display: flex;
  padding: 12px 16px;
  align-items: center;
  gap: 10px;
  align-self: stretch;

  color: var(--lido-color-secondary);
  font-size: 12px;
  line-height: 20px;
  text-transform: initial;
  // keeps long items like "Wrap & Unwrap" on one line, the menu grows instead
  white-space: nowrap;

  &:visited {
    color: var(--lido-color-secondary);
  }

  // Fix the highlight by click
  -webkit-tap-highlight-color: transparent;
  outline: none;

  // Backgrounds
  background: var(--lido-color-controlBg);

  ${({ theme, $active }) =>
    $active &&
    css`
      background: ${popupItemActiveBg(theme)};

      ${NavigationDropDownIcon} {
        color: var(--lido-color-primary);
      }
    `}

  &:not(:disabled):hover,
  &:focus-visible {
    background: ${({ theme }) => popupItemActiveBg(theme)};
  }
`;

export const NavigationDropDownArrow = styled(ArrowBottom)<{
  $opened: boolean;
}>`
  // stays gray, unlike the section icon, which turns blue when active
  && {
    width: 24px;
    height: 24px;
    margin: 0 0 0 4px;
    opacity: 1;
    color: var(--lido-color-textSecondary);
    fill: currentColor;
  }

  transform: rotate(${({ $opened }) => ($opened ? 180 : 0)}deg);
  transition: transform ${({ theme }) => theme.duration.norm} ease;
`;

export const NavigationDropDownMenu = styled(PopupStyled)`
  top: calc(100% + 9px);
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

// grid rows animate between 0 and the content height without hardcoding it
export const MobileTrackCollapse = styled.div<{ $expanded: boolean }>`
  display: grid;
  grid-template-rows: ${({ $expanded }) => ($expanded ? '1fr' : '0fr')};
  opacity: ${({ $expanded }) => ($expanded ? 1 : 0)};
  // hidden only after collapsing, so collapsed links are out of focus order
  visibility: ${({ $expanded }) => ($expanded ? 'visible' : 'hidden')};
  transition:
    grid-template-rows 220ms ease,
    opacity 180ms ease,
    visibility 0s ${({ $expanded }) => ($expanded ? '0s' : '220ms')};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const MobileTrackClip = styled.div`
  min-height: 0;
  overflow: hidden;
`;

const TRACK_PADDING = 2;
const TRACK_GAP = 2;

export const MobileTrack = styled.div<{ $count: number }>`
  position: relative;
  display: grid;
  // equal columns, the pill position is computed from the index
  grid-template-columns: repeat(${({ $count }) => $count}, minmax(0, 1fr));
  gap: ${TRACK_GAP}px;
  margin: 10px 10px 0;
  padding: ${TRACK_PADDING}px;

  background: var(--lido-color-background);
  border-radius: 14px;
`;

// active background, slides between items
export const MobileTrackPill = styled.div<{ $count: number; $index?: number }>`
  position: absolute;
  top: ${TRACK_PADDING}px;
  bottom: ${TRACK_PADDING}px;
  left: ${TRACK_PADDING}px;
  width: calc(
    (100% - ${({ $count }) => TRACK_PADDING * 2 + TRACK_GAP * ($count - 1)}px) /
      ${({ $count }) => $count}
  );
  transform: translateX(
    calc(${({ $index = 0 }) => $index} * (100% + ${TRACK_GAP}px))
  );
  opacity: ${({ $index }) => ($index === undefined ? 0 : 1)};

  background: var(--lido-color-foreground);
  border-radius: 11px;
  box-shadow: 0 1px 4px rgba(39, 56, 82, 0.12);
  transition: transform 220ms ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const MobileTrackLink = styled(LocalLink)`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  border-radius: 11px;

  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;

  &,
  &:visited,
  &:hover {
    color: var(--lido-color-textSecondary);
  }

  // 44px tap zone
  &::after {
    content: '';
    position: absolute;
    inset: -4px 0;
  }

  &[aria-current='page'] {
    color: var(--lido-color-text);
  }

  ${mobileNavFocusCss}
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

export const MobileTabLink = styled(LocalLink)<{ $showNew?: boolean }>`
  ${mobileTabCss}
  ${({ $showNew }) => $showNew && newBadgeCss}
`;

export const MobileTabExternalLink = styled.a`
  ${mobileTabCss}
  text-decoration: none;

  & > span {
    display: inline-flex;
    align-items: center;
  }
`;

// actual mobile navigation height for the footer and sticky elements;
// `html:root` wins over the default `:root` value in the global styles
export const MobileNavHeight = createGlobalStyle<{ $height: number }>`
  html:root {
    --nav-mobile-height: ${({ $height }) => $height}px;
  }
`;
