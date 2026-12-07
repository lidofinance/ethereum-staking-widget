import { Card, DataList, RichInput } from '@lidofinance/lido-app-ui';
import styled from 'styled-components';

// no border of its own: the input's is the only one; its corners clip what spans it
export const AmountCardStyled = styled(Card)`
  overflow: hidden;
  border: none;
  border-radius: var(--lido-app-ui-border-radius-md);
  background-color: var(--lido-app-ui-color-background-default);
`;

export const FullWidthInput = styled(RichInput)`
  width: 100%;
  border-radius: var(--lido-app-ui-border-radius-md);
`;

export const AmountCardFooter = styled(DataList)`
  padding-block: var(--lido-app-ui-space-24);
`;

// across the card's bottom edge
export const AmountCardBanner = styled.div`
  align-self: stretch;
`;
