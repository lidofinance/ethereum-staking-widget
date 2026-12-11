import styled, { css, keyframes } from 'styled-components';

import { COWSWAP_CARD_RADIUS_PX } from './consts';

export const FallbackContainer = styled.div`
  display: flex;
  align-self: stretch;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  padding: 0 var(--lido-app-ui-space-24);
  border-radius: var(--lido-app-ui-border-radius-md);
  background-color: var(--lido-app-ui-color-background-default);
`;

export const DexWrapper = styled.div<{ $minHeight: number }>`
  position: relative;
  width: 100%;
  height: 100%;
  min-height: ${({ $minHeight }) => $minHeight}px;
`;

const fadeOut = keyframes`
  from { opacity: 1; }
  to   { opacity: 0; pointer-events: none; }
`;

// over the widget, matching its card, until it is ready
export const LoaderCover = styled.div<{
  $isVisible: boolean;
  $maxWidth?: number;
}>`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-width: ${({ $maxWidth }) => ($maxWidth ? `${$maxWidth}px` : 'none')};
  height: 100%;
  margin: 0 auto;
  border-radius: ${COWSWAP_CARD_RADIUS_PX}px;
  background-color: var(--lido-app-ui-color-background-default);

  ${({ $isVisible }) =>
    $isVisible
      ? css`
          // opaque: the widget behind it shows its default colors until its styles apply
          opacity: 1;
        `
      : css`
          animation: ${fadeOut} 0.3s ease forwards;
          pointer-events: none;
        `}
`;
