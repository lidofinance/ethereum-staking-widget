import styled from 'styled-components';
import { Card } from '@lidofinance/lido-app-ui';

import { MOBILE_MEDIA } from 'styles/constants';

export const AddressCardStyled = styled(Card).attrs({ padding: 0 })`
  && {
    padding: var(--lido-app-ui-space-24) var(--lido-app-ui-space-32);

    ${MOBILE_MEDIA} {
      padding: var(--lido-app-ui-space-20);
    }
  }
`;

export const StatsRow = styled.div`
  display: flex;
  gap: var(--lido-app-ui-space-32);
`;

// a stat's value over its fiat, at the row's end
export const MobileStatValue = styled.span`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
`;

// the page on screen while the next one loads
export const HistoryPending = styled.div`
  tbody {
    transition: opacity 0.2s;
  }

  &[data-pending='true'] tbody {
    opacity: 0.5;
  }

  /* the table has no hook for its head: hidden by the wrapper */
  &[data-headless='true'] thead {
    display: none;
  }
`;

export const HistoryState = styled.div`
  display: flex;
  min-height: 420px;
  align-items: center;
  justify-content: center;
`;

// a two-line history row on a phone: date / type, change / fiat change
export const HistoryCell = styled.span<{ $end?: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: ${({ $end }) => ($end ? 'flex-end' : 'flex-start')};
`;

export const ToolbarFilters = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--lido-app-ui-space-8) var(--lido-app-ui-space-24);

  ${MOBILE_MEDIA} {
    column-gap: var(--lido-app-ui-space-16);
  }
`;

// on a phone the actions get their own row, the currency takes what is left
export const ToolbarActions = styled.div`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-12);

  ${MOBILE_MEDIA} {
    width: 100%;
  }
`;

export const CurrencyField = styled.div`
  ${MOBILE_MEDIA} {
    flex: 1;
  }
`;
