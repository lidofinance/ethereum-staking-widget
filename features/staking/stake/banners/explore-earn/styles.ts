import styled from 'styled-components';

import GlowSrc from 'assets/banners/explore-earn-glow.svg';
import { MOBILE_MEDIA } from 'styles/constants';

// beside the page in its corner; in the page flow on a phone
export const Card = styled.aside`
  position: fixed;
  left: var(--lido-app-ui-space-20);
  bottom: var(--lido-app-ui-space-20);
  z-index: 10;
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

  ${MOBILE_MEDIA} {
    position: relative;
    left: auto;
    bottom: auto;
    z-index: auto;
    width: 100%;
  }
`;

// drawn from the top right corner, as in the design
export const Glow = styled.img.attrs({ src: GlowSrc, alt: '' })`
  position: absolute;
  top: -85px;
  right: -121px;
  width: 531px;
  height: 267.4px;
  max-width: none;
  pointer-events: none;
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

export const Close = styled.div`
  position: absolute;
  top: 7px;
  right: 7px;
`;
