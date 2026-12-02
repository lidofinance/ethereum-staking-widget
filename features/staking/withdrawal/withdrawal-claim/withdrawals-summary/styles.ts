import { IconArrowRight, TextLink } from '@lidofinance/lido-app-ui';
import styled from 'styled-components';

import {
  cardButton,
  cardButtonInteractive,
  motionCollapse,
} from '../../../utils';

export const WithdrawalsCollapse = styled.div`
  ${motionCollapse()}
  &[aria-hidden] {
    display: none;
  }
`;

// the single child motionCollapse clips
export const WithdrawalsClip = styled.div`
  display: flex;
  flex-direction: column;
`;

// the whole row clicks through the arrow's overlay; only the arrow is a
// focus / screen reader stop
export const WithdrawalsRow = styled.div`
  ${cardButton}
  ${cardButtonInteractive}
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--lido-app-ui-space-16);
`;

export const ArrowButton = styled.button`
  all: unset;
  display: flex;
  cursor: pointer;

  // stretches the hit area over the whole row
  &::after {
    content: '';
    position: absolute;
    inset: 0;
  }

  &:focus-visible::after {
    outline: 2px solid var(--lido-app-ui-color-border-active);
    outline-offset: -2px;
  }
`;

// above ArrowButton's overlay, so the claim click stays its own
export const ClaimLink = styled(TextLink)`
  position: relative;
  z-index: 1;

  // a disabled TextLink drops pointer events, so its click would open the
  // modal; doubled class outranks the library rule in any stylesheet order
  &&:disabled {
    pointer-events: auto;
    cursor: default;
  }
`;

export const ArrowRight = styled(IconArrowRight).attrs({
  width: 16,
  height: 16,
  'aria-hidden': 'true',
})`
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  color: var(--lido-app-ui-color-icons-secondary);
`;
