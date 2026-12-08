import styled from 'styled-components';

// the rows sit in the position card, under the position
export const Requests = styled.div`
  display: flex;
  flex-direction: column;
  border-top: 1px solid var(--lido-app-ui-color-border-default);
`;

export const Row = styled.div`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-16);
  padding: var(--lido-app-ui-space-12) var(--lido-app-ui-space-16);

  & + & {
    border-top: 1px solid var(--lido-app-ui-color-border-default);
  }
`;

export const RowText = styled.span`
  display: inline-flex;
  flex: 1 1 auto;
  align-items: center;
  gap: var(--lido-app-ui-space-4);
  min-width: 0;
`;
