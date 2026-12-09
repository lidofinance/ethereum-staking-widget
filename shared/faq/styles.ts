import { Accordion } from '@lidofinance/lido-app-ui';
import styled from 'styled-components';

// the last one's divider is the drawer's edge
export const Item = styled(Accordion)`
  &:last-child {
    border-bottom: none;
  }
`;

// a list inside an answer, `as="ol"` for steps
export const FaqAnswerList = styled.ul`
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-8);
  margin: 0;
  padding-left: var(--lido-app-ui-space-20);
`;
