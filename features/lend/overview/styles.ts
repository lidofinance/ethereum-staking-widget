import styled from 'styled-components';

import { tablet } from '../styles';

export const Summary = styled.div`
  && {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    background: var(--lido-app-ui-color-background-surface);
    border: 1px solid rgba(0, 0, 0, 0.06);
    padding: 32px 0;
    gap: 32px;
    border-radius: 20px;
    @media ${tablet} {
      padding-block: 20px;
    }
  }
`;

export const Stats = styled.div`
  display: flex;
  width: 100%;
  box-sizing: border-box;
  align-items: flex-start;
  gap: 20px;
  padding-inline: 32px;
  > * {
    flex: 1 1 0;
  }
  @media ${tablet} {
    flex-wrap: wrap;
    row-gap: 32px;
    padding-inline: 20px;
    > * {
      flex: 1 1 calc(50% - 10px);
      min-width: min-content;
      align-items: flex-start;
    }
  }
`;
