import { Stack, downQuery, type StackProps } from '@lidofinance/lido-app-ui';
import styled from 'styled-components';

const MAIN_COLUMN_WIDTH = 620;
const SIDE_COLUMN_WIDTH = 360;

export const PageRoot = styled.div`
  width: 100%;
  max-width: ${MAIN_COLUMN_WIDTH + SIDE_COLUMN_WIDTH + 20}px;
  margin: 0 auto;
  padding-top: var(--lido-app-ui-space-32);
  font-family: var(--lido-app-ui-font-family);
  color: var(--lido-app-ui-color-text-default);

  @media ${downQuery('lg')} {
    max-width: ${MAIN_COLUMN_WIDTH}px;
  }
`;

// one column below lg: hero, then the side panel, then the other cards
export const PageColumns = (props: StackProps) => (
  <Stack
    direction={{ base: 'row', lgDown: 'column' }}
    align={{ base: 'start', lgDown: 'stretch' }}
    gap={{ base: 20, lgDown: 12 }}
    {...props}
  />
);

export const MainColumn = styled.div`
  display: flex;
  flex: 1 1 ${MAIN_COLUMN_WIDTH}px;
  flex-direction: column;
  gap: var(--lido-app-ui-space-12);
  min-width: 0;

  // the children join the parent flex column, so the side panel can go between them
  @media ${downQuery('lg')} {
    display: contents;
  }
`;

export const CardsStack = styled(Stack).attrs({ gap: 12 })`
  min-width: 0;

  @media ${downQuery('lg')} {
    order: 2;
  }
`;

export const SideColumn = styled.div`
  position: sticky;
  // below the sticky header
  top: calc(var(--lido-app-ui-sticky-top, 0px) + var(--lido-app-ui-space-16));
  flex: 0 0 ${SIDE_COLUMN_WIDTH}px;
  min-width: 0;
  scroll-margin-top: var(--lido-app-ui-space-16);

  @media ${downQuery('lg')} {
    position: static;
    order: 1;
    flex-basis: auto;
  }
`;
