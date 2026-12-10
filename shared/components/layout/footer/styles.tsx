import styled from 'styled-components';
import { Description } from '@lidofinance/lido-app-ui';

import { MOBILE_MEDIA } from 'styles/constants';

// the page column's width, above the footer's links
export const Disclaimer = styled(Description)`
  box-sizing: border-box;
  width: 100%;
  max-width: calc(1000px + var(--lido-app-ui-page-gutter) * 2);
  margin: 0 auto;
  padding: var(--lido-app-ui-space-52) var(--lido-app-ui-page-gutter)
    var(--lido-app-ui-space-32);
  text-align: center;

  ${MOBILE_MEDIA} {
    text-align: left;
  }
`;
