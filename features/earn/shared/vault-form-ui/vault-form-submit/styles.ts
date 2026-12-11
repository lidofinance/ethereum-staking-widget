import styled from 'styled-components';

export const SubmitSection = styled.div`
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--lido-app-ui-space-12);
`;

export const Note = styled.span`
  display: inline-flex;
  align-self: center;
  align-items: center;
  gap: var(--lido-app-ui-space-4);
  color: var(--lido-app-ui-color-text-tertiary);

  & > svg {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
  }
`;
