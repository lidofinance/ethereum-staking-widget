import { Block } from '@lidofinance/lido-ui';
import styled from 'styled-components';

import { Fallback } from 'shared/wallet/fallback/fallback';

// the CoW card is capped at this width and centered in its iframe
export const SWAP_CARD_MAX_WIDTH = 470;
// the design shadow of the card; the host block is transparent
export const SWAP_CARD_SHADOW = '0px 12px 6px rgba(5, 43, 101, 0.06)';

export const SwapBlock = styled(Block).attrs({ paddingLess: true })`
  // CoW draws its own card, narrower than the iframe; the gap must not show
  background: transparent;
`;

export const SwapFallback = styled(Fallback)`
  max-width: ${SWAP_CARD_MAX_WIDTH}px;
  margin-left: auto;
  margin-right: auto;
`;
