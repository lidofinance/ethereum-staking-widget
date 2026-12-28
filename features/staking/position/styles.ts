import { Card, Typography } from '@lidofinance/lido-app-ui';
import styled from 'styled-components';

import { motionFade } from 'shared/motion';

export const BorderedCard = styled(Card).attrs({
  padding: 0,
  gap: 0,
  clip: true,
  align: 'stretch',
})`
  --lido-custom-position-block-min-height: 72px;

  border: 1px solid var(--lido-app-ui-color-border-default);
  border-radius: var(--lido-app-ui-border-radius-md);
`;

export const UnconnectedText = styled(Typography).attrs({
  variant: 'bodyLarge',
  weight: 'bold',
})`
  min-height: var(--lido-custom-position-block-min-height);
  display: flex;
  align-items: center;
  justify-self: center;
  gap: var(--lido-app-ui-space-12);
  padding-inline: var(--lido-app-ui-space-12);
  padding-block: var(--lido-app-ui-space-16);
  ${motionFade()}
`;
