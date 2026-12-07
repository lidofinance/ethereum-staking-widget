import { Card, DataList, RichInput } from '@lidofinance/lido-app-ui';
import styled from 'styled-components';

export const AmountCardStyled = styled(Card)`
  border: 1px solid var(--lido-app-ui-color-border-default);
  border-radius: var(--lido-app-ui-border-radius-md);
  background-color: var(--lido-app-ui-color-background-default);
`;

// the input's border sits over the card's
export const FullWidthInput = styled(RichInput)`
  border-radius: var(--lido-app-ui-border-radius-md);
  width: calc(100% + 2px);
  margin-top: -1px;
  margin-left: -1px;
`;

export const AmountCardFooter = styled(DataList)`
  padding-block: var(--lido-app-ui-space-24);
`;

// the card's bottom edge: its corners clip what spans it
export const AmountCardBanner = styled.div`
  align-self: stretch;
  overflow: hidden;
  border-radius: 0 0 var(--lido-app-ui-border-radius-md)
    var(--lido-app-ui-border-radius-md);
`;
