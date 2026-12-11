import styled from 'styled-components';
import { MessageBox } from '@lidofinance/lido-app-ui';

// the CoW card is capped at this width and centered in its iframe
export const SWAP_CARD_MAX_WIDTH = 470;
// the design shadow of the card; the host block is transparent
export const SWAP_CARD_SHADOW = '0px 12px 6px rgba(5, 43, 101, 0.06)';

// as wide as the CoW card under it
export const SwapErrorBox = styled(MessageBox)`
  max-width: ${SWAP_CARD_MAX_WIDTH}px;
  margin-left: auto;
  margin-right: auto;
`;
