import styled from 'styled-components';
import { Card } from '@lidofinance/lido-app-ui';

import { MOBILE_MEDIA } from 'styles/constants';

export const AddressCardStyled = styled(Card)`
  && {
    padding: var(--lido-app-ui-space-24) var(--lido-app-ui-space-32);

    ${MOBILE_MEDIA} {
      padding: var(--lido-app-ui-space-20);
    }
  }
`;

// the page on screen while the next one loads; the head hidden when asked
export const HistoryFrame = styled.div`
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

// on a phone the actions get their own row, the currency takes what is left
export const ToolbarActions = styled.div`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-12);

  ${MOBILE_MEDIA} {
    width: 100%;
  }
`;
