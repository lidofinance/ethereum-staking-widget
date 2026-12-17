import styled from 'styled-components';
import { DataList, TextLink } from '@lidofinance/lido-app-ui';

export const InfoList = styled(DataList)`
  && {
    gap: var(--lido-app-ui-space-12);
  }
`;

// a partner name is a link in the default text colour, as in the design
export const PartnerLink = styled(TextLink)`
  && {
    color: var(--lido-app-ui-color-text-default);
  }

  &&:hover {
    color: var(--lido-app-ui-color-text-active);
  }
`;
