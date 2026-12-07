import styled from 'styled-components';
import { Description } from '@lidofinance/lido-app-ui';

import { MOBILE_MEDIA } from 'styles/constants';
import { devicesHeaderMedia } from 'styles/global';

export const PageMain = styled.main<{ $wide?: boolean }>`
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-32);
  width: 100%;
  max-width: ${({ $wide }) => ($wide ? '1040px' : '520px')};
  margin: 0 auto;
  padding: var(--lido-app-ui-space-40) 0;

  ${MOBILE_MEDIA} {
    gap: var(--lido-app-ui-space-20);
    max-width: none;
    padding: var(--lido-app-ui-space-24) var(--lido-app-ui-space-12);
  }
`;

// on desktop the header carries them
export const OnlyMobileNav = styled.div`
  display: none;

  @media ${devicesHeaderMedia.mobile} {
    display: block;

    &:empty {
      display: none;
    }
  }
`;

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
