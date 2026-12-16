import { Stack, Typography } from '@lidofinance/lido-app-ui';
import styled from 'styled-components';

import { MOBILE_MEDIA } from 'styles/constants';

const CARDS_MAX_WIDTH = 800;
const PAGE_MAX_WIDTH = 1000;

export const ListRoot = styled(Stack)`
  width: 100%;
  max-width: ${PAGE_MAX_WIDTH}px;
  margin: 0 auto;
  font-family: var(--lido-app-ui-font-family);
  color: var(--lido-app-ui-color-text-default);
`;

export const Hero = styled(Stack)`
  padding-top: var(--lido-app-ui-space-32);
  text-align: center;
  text-wrap: balance;

  ${MOBILE_MEDIA} {
    padding-top: var(--lido-app-ui-space-24);
  }
`;

// h1 on desktop, h2 sizes on mobile
export const HeroTitle = styled(Typography)`
  ${MOBILE_MEDIA} {
    && {
      font-size: var(--lido-app-ui-font-size-h2);
      line-height: var(--lido-app-ui-line-height-h2);
      letter-spacing: var(--lido-app-ui-letter-spacing-h2);
    }
  }
`;

export const CardsColumn = styled(Stack)`
  width: 100%;
  max-width: ${CARDS_MAX_WIDTH}px;
  padding-top: var(--lido-app-ui-space-32);

  ${MOBILE_MEDIA} {
    padding-top: var(--lido-app-ui-space-24);
  }
`;

export const LegacyVaults = styled.div`
  padding: var(--lido-app-ui-space-8) var(--lido-app-ui-space-32);
  border-radius: var(--lido-app-ui-border-radius-lg);
  background: var(--lido-app-ui-color-background-default);

  ${MOBILE_MEDIA} {
    padding: var(--lido-app-ui-space-8) var(--lido-app-ui-space-16);
  }
`;

export const LegacyVaultsList = styled(Stack)`
  // the Accordion body adds 24px below; the last row padding is enough
  margin-bottom: calc(-1 * var(--lido-app-ui-space-24));
  color: var(--lido-app-ui-color-text-default);
`;
