import styled from 'styled-components';
import { Description } from '@lidofinance/lido-app-ui';

import { MOBILE_MEDIA } from 'styles/constants';

// the design's footer disclaimer, above the footer's links
export const Disclaimer = styled(Description)`
  box-sizing: border-box;
  width: 100%;
  max-width: 1064px;
  margin: 0 auto;
  padding: var(--lido-app-ui-space-52) var(--lido-app-ui-space-32) 0;
  text-align: center;

  ${MOBILE_MEDIA} {
    padding: var(--lido-app-ui-space-52) var(--lido-app-ui-space-12) 0;
    text-align: left;
  }
`;
