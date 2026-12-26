import { Stack } from '@lidofinance/lido-app-ui';
import styled from 'styled-components';

import { MOBILE_MEDIA } from 'styles/constants';

export const RowRoot = styled(Stack)`
  position: relative;
  padding: var(--lido-app-ui-space-32) 0;

  ${MOBILE_MEDIA} {
    padding: var(--lido-app-ui-space-24) 0;
  }
`;

export const RowOverlayLink = styled.a`
  && {
    position: absolute;
    inset: 0;
    z-index: 1;
  }
`;

export const RowIcon = styled.div`
  display: grid;
  flex: 0 0 80px;
  place-items: center;
  width: 80px;
  height: 80px;

  ${MOBILE_MEDIA} {
    flex-basis: 48px;
    width: 48px;
    height: 48px;
  }
`;

// sits over the overlay link, so the tooltip and the button get the pointer
export const RowInteractive = styled.span`
  position: relative;
  z-index: 2;
  display: inline-flex;
`;

// a tooltip tag: keeps the arrow cursor over its text
export const RowTagTrigger = styled(RowInteractive)`
  cursor: default;
`;
