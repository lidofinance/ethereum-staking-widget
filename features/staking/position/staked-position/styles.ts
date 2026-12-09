import {
  Description,
  IconChevronDown,
  Typography,
} from '@lidofinance/lido-app-ui';
import styled from 'styled-components';

import { motionFade } from 'shared/motion';

import { cardButton, cardButtonInteractive } from '../../utils';

export const PositionGrid = styled.button`
  ${cardButton}
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-rows: auto;

  min-height: var(--lido-custom-position-block-min-height);

  &[data-clickable='true'] {
    ${cardButtonInteractive}

    &[data-toggled='true'] {
      background-color: var(--lido-app-ui-color-background-default-pressed);
    }
  }

  ${motionFade()}
`;

export const ChevronDown = styled(IconChevronDown).attrs({
  width: 12,
  height: 12,
  'aria-hidden': 'true',
})`
  display: inline-block;
  width: 12px;
  height: 12px;
  vertical-align: -1px;

  transition: transform var(--lido-app-ui-duration-base)
    var(--lido-app-ui-easing-move);
  &[data-toggled='true'] {
    transform: rotate(180deg);
  }
`;

// `forwardedAs`: a plain `as` is taken by styled-components and drops
// the Typography with all its classes
export const PositionTitle = styled(Description).attrs({
  color: 'secondary',
  forwardedAs: 'span',
})`
  grid-column: 1;
  grid-row: 1;
`;

export const PositionAmount = styled(Typography).attrs({
  variant: 'bodyLarge',
  weight: 'semibold',
  color: 'default',
  forwardedAs: 'span',
})`
  grid-column: 1;
  grid-row: 2;
`;

export const PositionAPR = styled(Typography).attrs({
  variant: 'body',
  weight: 'semibold',
  color: 'default',
  forwardedAs: 'span',
})`
  grid-column: 2;
  grid-row: 1 / 3;
  align-self: center;
`;
