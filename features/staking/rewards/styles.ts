import styled from 'styled-components';
import { Card, Divider, StatItem } from '@lidofinance/lido-app-ui';

export const AddressCardStyled = styled(Card).attrs({ padding: 0 })`
  && {
    padding: var(--lido-app-ui-space-24) var(--lido-app-ui-space-32);
  }
`;

// lido-app-ui's sm breakpoint: the stats go two by two, without dividers
const NARROW = '@media (max-width: 600px)';

export const StatsRow = styled.div`
  display: flex;
  gap: var(--lido-app-ui-space-32);

  ${NARROW} {
    flex-wrap: wrap;
    row-gap: var(--lido-app-ui-space-20);
  }
`;

// StatItem shares the row equally on its own (flex: 1 0 0)
export const Stat = styled(StatItem).attrs({ size: 'small', align: 'left' })`
  ${NARROW} {
    flex-basis: calc(50% - var(--lido-app-ui-space-16));
  }
`;

export const StatDivider = styled(Divider).attrs({ orientation: 'vertical' })`
  ${NARROW} {
    display: none;
  }
`;

// the page on screen while the next one loads
export const HistoryPending = styled.div`
  tbody {
    transition: opacity 0.2s;
  }

  &[data-pending='true'] tbody {
    opacity: 0.5;
  }
`;

export const HistoryState = styled.div`
  display: flex;
  min-height: 420px;
  align-items: center;
  justify-content: center;
`;
