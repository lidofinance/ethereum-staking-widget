import styled from 'styled-components';
import { H2, InfoTooltip } from '@lidofinance/lido-app-ui';

import { tablet } from '../styles';

export const Heading = styled(H2)`
  && {
    font: 400 28px/38px var(--lido-app-ui-font-family);
    letter-spacing: -0.84px;
    margin: 0;
  }
`;

export const Panel = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 60px;
  padding: 32px;
  border: 1px solid rgba(0, 0, 0, 0.06);
  border-radius: 20px;
  background: var(--lido-app-ui-color-background-surface);
  overflow: clip;
  @media ${tablet} {
    flex-direction: column;
    align-items: stretch;
    gap: 32px;
    padding: 20px;
  }
`;

export const Fields = styled.div`
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  gap: 32px;
  min-width: 0;
  > div > span:first-child {
    flex-wrap: nowrap;
    > :last-child {
      flex-shrink: 0;
    }
  }
  @media ${tablet} {
    flex: none;
  }
`;

export const ChartSlot = styled.div`
  flex: 0 1 422px;
  min-width: 280px;
  height: 248px;
  @media ${tablet} {
    flex: none;
    align-self: center;
    width: 100%;
    min-width: min(254px, calc(100% + 20px));
  }
`;

export const Info = styled(InfoTooltip)`
  &&,
  && svg {
    width: 20px;
    height: 20px;
  }
`;
