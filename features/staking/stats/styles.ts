import styled from 'styled-components';

import { motionFade } from 'shared/motion';

export const StatsStack = styled.div`
  min-height: 24px;

  display: grid;
  /* 1fr keeps a min-content floor: equal columns while they fit,
     columns squeeze down to their content once the row gets too narrow */
  grid-template-columns: repeat(2, 1fr auto) 1fr;
  align-items: center;
  justify-items: center;
  column-gap: var(--lido-app-ui-space-4);
  white-space: nowrap;
  /* a very narrow screen clips the row instead of scrolling the page */
  overflow-x: hidden;

  ${motionFade()}
`;
