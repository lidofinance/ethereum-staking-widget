import styled from 'styled-components';

export const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-16);
`;

export const Section = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-8);
`;

export const Item = styled.div`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-8);
  line-height: 20px;
`;
