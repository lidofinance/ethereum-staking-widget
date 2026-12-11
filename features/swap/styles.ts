import styled, { css } from 'styled-components';
import { H2, MessageBox } from '@lidofinance/lido-app-ui';

import { COWSWAP_WIDGET_BOTTOM_SPACE_PX } from 'modules/dexes/cowswap';

// the CoW card is capped at this width and centered in its iframe
export const SWAP_CARD_MAX_WIDTH = 470;
// the design shadow of the card; the host block is transparent
export const SWAP_CARD_SHADOW = '0px 12px 6px rgba(5, 43, 101, 0.06)';

export const SwapTitle = styled(H2)`
  text-align: center;
`;

// as wide as the CoW card under it
export const SwapErrorBox = styled(MessageBox)`
  max-width: ${SWAP_CARD_MAX_WIDTH}px;
  margin-left: auto;
  margin-right: auto;
`;

// holds the banner above the widget: its tint shows around the card's rounded top corners;
// the border stays transparent without it, so the widget keeps its width
export const SwapCard = styled.div<{ $hasBanner: boolean }>`
  width: 100%;
  max-width: ${SWAP_CARD_MAX_WIDTH + 2}px;
  margin: 0 auto;
  border: 1px solid transparent;
  // the bottom hugs the card's 24px corners: no tint in them
  border-radius: var(--lido-app-ui-border-radius-lg)
    var(--lido-app-ui-border-radius-lg) 25px 25px;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease;

  ${({ $hasBanner }) =>
    $hasBanner &&
    css`
      overflow: hidden;
      border-color: var(--lido-app-ui-color-background-surface);
      background-color: var(--lido-app-ui-color-tint-active);
    `}
`;

// under the banner the card meets the border: the space under it is cut off
export const SwapWidgetSlot = styled.div<{ $trimBottom: boolean }>`
  margin-bottom: ${({ $trimBottom }) =>
    $trimBottom ? -COWSWAP_WIDGET_BOTTOM_SPACE_PX : 0}px;
`;
