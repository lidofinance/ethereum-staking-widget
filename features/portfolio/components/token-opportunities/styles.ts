import styled from 'styled-components';
import { downQuery } from '@lidofinance/lido-app-ui';

import { LocalLink } from 'shared/components/local-link';

import { COMPACT_QUERY } from '../../styles';

const ICON_SIZE = 44;

export const OpportunitiesSection = styled.section`
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-16);
`;

// two cards per row in the drawer; three in the wide sheet on tablets
export const CardsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--lido-app-ui-space-12);

  @media ${COMPACT_QUERY} {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  @media ${downQuery('sm')} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const Card = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--lido-app-ui-space-12);
  padding: var(--lido-app-ui-space-16);
  border-radius: var(--lido-app-ui-border-radius-lg);
  background: var(--lido-app-ui-color-background-default);
`;

export const CardIcon = styled.span`
  display: block;
  flex-shrink: 0;
  width: ${ICON_SIZE}px;
  height: ${ICON_SIZE}px;

  svg {
    display: block;
    width: 100%;
    height: 100%;
  }
`;

export const CardText = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

// the app-ui outline small button as a LocalLink; margin-top keeps it at the card bottom
export const CtaLocalLink = styled(LocalLink)`
  display: inline-flex;
  margin-top: auto;
  align-items: center;
  height: 36px;
  padding: 0 24px;
  border: 1px solid var(--lido-app-ui-color-border-default);
  border-radius: var(--lido-app-ui-border-radius-button);
  background: transparent;
  font-size: 14px;
  line-height: 24px;
  font-weight: 600;
  letter-spacing: -0.14px;
  white-space: nowrap;
  text-decoration: none;

  // beats the global link colors (styles/global.ts) in every state
  &&,
  &&:link,
  &&:visited,
  &&:hover,
  &&:active {
    color: var(--lido-app-ui-color-text-default);
  }

  &:hover {
    background: var(--lido-app-ui-color-background-transparent-hover);
  }
`;
