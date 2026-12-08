import styled from 'styled-components';
import { CloseButton } from '@lidofinance/lido-app-ui';

import { devicesHeaderMedia } from 'styles/global';

import { Glow } from '../core';

// beside the page in its corner; in the page flow with the mobile navigation
export const Card = styled.aside`
  position: fixed;
  left: var(--lido-app-ui-space-20);
  bottom: var(--lido-app-ui-space-20);
  z-index: var(--lido-app-ui-z-index-fab);
  width: 240px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-24);
  padding: var(--lido-app-ui-space-24);
  overflow: hidden;
  border: 1px solid var(--lido-app-ui-color-border-default);
  border-radius: var(--lido-app-ui-border-radius-md);
  background-color: var(--lido-app-ui-color-background-surface);

  @media ${devicesHeaderMedia.mobile} {
    position: relative;
    left: auto;
    bottom: auto;
    z-index: auto;
    width: 100%;
  }
`;

// drawn from the top right corner, as in the design
export const ExploreGlow = styled(Glow)`
  top: -85px;
  right: -121px;
  width: 531px;
  height: 267.4px;
`;

export const IconTile = styled.div`
  position: relative;
  width: 60px;
  height: 60px;
  overflow: hidden;
  border-radius: 12.6px;
  background: linear-gradient(
    132deg,
    rgba(249, 249, 251, 0.9) 18.25%,
    rgba(231, 170, 255, 0.9) 100%
  );
`;

export const TileIcon = styled.span`
  position: absolute;
  top: 8.25px;
  left: 5.25px;
  display: flex;
`;

export const Content = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-8);
`;

export const Title = styled.p`
  margin: 0;
  color: var(--lido-app-ui-color-text-default);
  font-family: var(--lido-app-ui-font-family);
  font-size: 20px;
  font-weight: var(--lido-app-ui-font-weight-medium);
  line-height: 1.5;
  letter-spacing: var(--lido-app-ui-letter-spacing-label);
`;

export const Close = styled(CloseButton)`
  position: absolute;
  top: 7px;
  right: 7px;
`;
