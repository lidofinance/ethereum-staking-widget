import styled from 'styled-components';
import { StatItem, TextLink, downQuery } from '@lidofinance/lido-app-ui';

import { EarnCard } from '../../earn-card';

const ILLUSTRATION_SIZE = 60;
const TOKEN_ICON_SIZE = 32;
const CHAIN_BADGE_SIZE = 12;

// TextLink has only a trailing icon; the design puts the arrow before the text
export const BackLink = styled(TextLink)`
  && svg {
    width: 16px;
    height: 16px;
    margin-right: var(--lido-app-ui-space-4);
    vertical-align: -3px;
  }
`;

export const BackLinkRow = styled.div`
  margin-bottom: var(--lido-app-ui-space-16);
`;

// hero

export const Identity = styled.div`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-20);

  @media ${downQuery('sm')} {
    gap: var(--lido-app-ui-space-12);
  }
`;

export const Illustration = styled.span`
  flex: 0 0 ${ILLUSTRATION_SIZE}px;
  width: ${ILLUSTRATION_SIZE}px;
  height: ${ILLUSTRATION_SIZE}px;

  & > svg {
    display: block;
    width: 100%;
    height: 100%;
  }
`;

export const TitleRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--lido-app-ui-space-8) var(--lido-app-ui-space-20);
  min-width: 0;
`;

// a tooltip tag: keeps the arrow cursor over its text
export const TooltipTrigger = styled.span`
  display: inline-flex;
  cursor: default;
`;

export const TvlStat = styled(StatItem)`
  && {
    gap: 0;
  }
`;

// position card

export const PositionCaption = styled.div`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-6);
  padding: var(--lido-app-ui-space-8);
`;

export const PositionItem = styled.div`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-12);
  padding: var(--lido-app-ui-space-8);
`;

// the chain badge sits over the bottom right corner of the token icon
export const TokenIconBox = styled.span`
  display: inline-flex;
  flex-shrink: 0;
  align-items: flex-end;

  & > svg:first-child {
    width: ${TOKEN_ICON_SIZE}px;
    height: ${TOKEN_ICON_SIZE}px;
    margin-right: -${CHAIN_BADGE_SIZE}px;
  }

  & > svg + svg {
    width: ${CHAIN_BADGE_SIZE}px;
    height: ${CHAIN_BADGE_SIZE}px;
  }
`;

export const PositionText = styled.div`
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
`;

// disclosure

export const DisclosureText = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-8);
  font-size: var(--lido-app-ui-font-size-label);
  font-weight: var(--lido-app-ui-font-weight-regular);
  line-height: var(--lido-app-ui-line-height-label);
  letter-spacing: var(--lido-app-ui-letter-spacing-label);
  color: var(--lido-app-ui-color-text-secondary);

  p {
    margin: 0;
  }
`;

// The request rows span the whole card width, like in the current vaults.
// An empty slot takes no space.
export const PositionRequests = styled.div`
  margin: var(--lido-app-ui-space-8) calc(-1 * var(--lido-app-ui-space-12))
    calc(-1 * var(--lido-app-ui-space-12));

  &:empty {
    display: none;
  }
`;

// upgrade card

const UPGRADE_BORDER = '#c9acff';

// the Figma file has no dark theme, so dark keeps the old block colors
export const UpgradeCard = styled(EarnCard)`
  && {
    // inside stroke, like in Figma: a border would make the card 2px larger
    box-shadow: inset 0 0 0 1px ${UPGRADE_BORDER};
    background:
      linear-gradient(
        84deg,
        rgba(201, 172, 255, 0.2) 11.77%,
        rgba(255, 206, 190, 0.2) 102.78%
      ),
      var(--lido-app-ui-color-background-surface);

    [data-lido-theme='dark'] & {
      background:
        linear-gradient(
          87deg,
          rgba(106, 154, 255, 0.2) -11.77%,
          rgba(201, 172, 255, 0.2) 21.01%,
          rgba(255, 206, 190, 0.2) 102.78%
        ),
        var(--lido-app-ui-color-background-surface);
    }
  }
`;

export const UpgradeLayout = styled.div`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-16);
`;

export const UpgradeBody = styled.div`
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  gap: var(--lido-app-ui-space-20);
  min-width: 0;
`;

export const UpgradeText = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-12);
`;

export const UpgradeList = styled.ul`
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const UpgradeItem = styled.li`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-12);

  & > svg {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
  }
`;

export const UpgradeActions = styled.div`
  display: flex;
  gap: var(--lido-app-ui-space-12);

  @media ${downQuery('sm')} {
    flex-direction: column;
  }
`;

export const UpgradeIllustration = styled.span`
  display: flex;
  flex-shrink: 0;

  @media ${downQuery('sm')} {
    display: none;
  }
`;
