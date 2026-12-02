import styled from 'styled-components';

// Should be proper lido-app-ui layout/pageContent components; the only
// place page widths live, the pages fill it
export const TemporaryV2Layout = styled.div<{ $wide?: boolean }>`
  display: flex;
  gap: 32px;
  flex-direction: column;
  margin: 0 auto;
  max-width: ${({ $wide }) => ($wide ? '1040px' : '520px')};
  width: 100%;
`;

export const TabsSizer = styled.div`
  width: 220px;
`;

export const LinkCards = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: var(--lido-app-ui-space-12);

  // side by side, one under the other on a phone
  > * {
    flex: 1 1 200px;
  }
`;

// under the title: the position, then the tab
export const CardBody = styled.div`
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: var(--lido-app-ui-space-16);
  margin-top: var(--lido-app-ui-space-12);
`;
