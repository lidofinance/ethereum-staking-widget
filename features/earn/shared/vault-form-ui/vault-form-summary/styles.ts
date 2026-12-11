import styled from 'styled-components';

// the gray card: the amount input on top, the transaction details below
export const SummaryCard = styled.div`
  display: flex;
  flex-direction: column;
  border-radius: var(--lido-app-ui-border-radius-md);
  background: var(--lido-app-ui-color-background-default);
`;

export const SummaryRows = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-12);
  padding: var(--lido-app-ui-space-24) var(--lido-app-ui-space-16);
`;

export const Row = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--lido-app-ui-space-12);
  min-height: 24px;
`;

export const RowLabel = styled.span`
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--lido-app-ui-space-4);
`;

export const RowValue = styled.span`
  display: inline-flex;
  align-items: center;
  gap: var(--lido-app-ui-space-8);
  min-width: 0;
  text-align: right;
`;
