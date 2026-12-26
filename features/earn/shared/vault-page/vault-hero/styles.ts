import { Stack, StatItem, downQuery } from '@lidofinance/lido-app-ui';
import styled from 'styled-components';

import { MOBILE_MEDIA } from 'styles/constants';

import { EarnCard } from '../../earn-card';
import { VaultVisual } from '../../vault-visual';

import { ICON_SIZE_MOBILE } from './consts';

export const HeroCard = styled(EarnCard)`
  && {
    position: relative;
    isolation: isolate;
  }
`;

export const HeroBody = styled(Stack)`
  width: 100%;
  padding: var(--lido-app-ui-space-32);

  ${MOBILE_MEDIA} {
    padding: 0;
  }
`;

export const HeroContent = styled(Stack)`
  ${MOBILE_MEDIA} {
    padding: var(--lido-app-ui-space-20) var(--lido-app-ui-space-20)
      var(--lido-app-ui-space-24);
  }
`;

export const HeroTitle = styled.h1`
  margin: 0;
  font-size: var(--lido-app-ui-font-size-h1);
  font-weight: var(--lido-app-ui-font-weight-regular);
  line-height: var(--lido-app-ui-line-height-h1);
  letter-spacing: var(--lido-app-ui-letter-spacing-h1);

  ${MOBILE_MEDIA} {
    font-size: var(--lido-app-ui-font-size-h2);
    font-weight: var(--lido-app-ui-font-weight-medium);
    line-height: var(--lido-app-ui-line-height-h2);
    letter-spacing: var(--lido-app-ui-letter-spacing-h2);
  }
`;

// body on desktop and body large on mobile
export const HeroDescription = styled.p`
  margin: 0;
  font-size: var(--lido-app-ui-font-size-label);
  font-weight: var(--lido-app-ui-font-weight-regular);
  line-height: var(--lido-app-ui-line-height-label);
  letter-spacing: var(--lido-app-ui-letter-spacing-label);

  ${MOBILE_MEDIA} {
    font-size: var(--lido-app-ui-font-size-body);
    line-height: var(--lido-app-ui-line-height-body);
    letter-spacing: var(--lido-app-ui-letter-spacing-body);
  }
`;

export const HeroStat = styled(StatItem)`
  && {
    flex: 1 1 0;
    gap: 0;
    min-width: 0;
  }
`;

// the rings are wider than the box; the card clips them
export const HeroVisual = styled(VaultVisual)`
  flex: 0 0 200px;
  height: 138px;
  z-index: -1;

  @media ${downQuery('lg')} {
    flex-basis: 160px;
    height: auto;
  }

  ${MOBILE_MEDIA} {
    flex-basis: auto;
    height: ${ICON_SIZE_MOBILE}px;
  }
`;
