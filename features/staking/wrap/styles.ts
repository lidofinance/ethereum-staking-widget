import styled from 'styled-components';
import { IconButton, TokenIcon } from '@lidofinance/lido-app-ui';

import { StyledFormController } from '../utils';

export const WrapFormController = styled(StyledFormController)`
  gap: var(--lido-app-ui-space-32);
`;

// the gap between the two cards; the flip button sits over its middle
export const FlipRow = styled.div`
  position: relative;
  display: flex;
  justify-content: center;
`;

export const FlipButton = styled(IconButton)`
  position: absolute;
  top: 50%;
  z-index: 1;
  transform: translateY(-50%);
`;

// two token glyphs, the second over the first's right half
export const PairLogo = styled.span`
  display: inline-flex;
  align-items: center;
`;

export const PairOverlapIcon = styled(TokenIcon)`
  margin-left: -8px;
`;
