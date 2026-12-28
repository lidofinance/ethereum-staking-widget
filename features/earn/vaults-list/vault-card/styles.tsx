import {
  Button,
  Card,
  DataList,
  Stack,
  StatItem,
} from '@lidofinance/lido-app-ui';
import styled from 'styled-components';

import { MOBILE_MEDIA } from 'styles/constants';

import { GeoNotice } from '../../shared/geo-notice';
import { VaultVisual } from '../../shared/vault-visual';

export const ICON_SIZE = 200;
export const ICON_SIZE_MOBILE = 144;

export const CardRoot = styled(Card)`
  && {
    position: relative;
    isolation: isolate;
    border-radius: 40px;
    transition: box-shadow 0.1s ease;

    // no shadow token of this size in lido-app-ui
    &:hover {
      box-shadow: 0 4px 64px 0 #a7c9eb66;
    }

    [data-lido-theme='dark'] &:hover {
      box-shadow: 0 4px 64px 0 #000;
    }
  }
`;

export const CardOverlayLink = styled.a`
  && {
    position: absolute;
    inset: 0;
    z-index: 1;
  }
`;

// the Card has no padding; the body sets it, so the mobile visual can span the full width
export const CardBody = styled(Stack)`
  width: 100%;
  padding: var(--lido-app-ui-space-32);

  ${MOBILE_MEDIA} {
    padding: 0;
  }
`;

export const CardContent = styled(Stack)`
  ${MOBILE_MEDIA} {
    padding: var(--lido-app-ui-space-20);
  }
`;

// the title is h1 in the desktop frames and h2 in the mobile frame
export const CardTitleText = styled.h2`
  margin: 0;
  font-size: var(--lido-app-ui-font-size-h1);
  font-weight: var(--lido-app-ui-font-weight-regular);
  line-height: var(--lido-app-ui-line-height-h1);
  letter-spacing: var(--lido-app-ui-letter-spacing-h1);

  ${MOBILE_MEDIA} {
    font-size: var(--lido-app-ui-font-size-h2);
    line-height: var(--lido-app-ui-line-height-h2);
    letter-spacing: var(--lido-app-ui-letter-spacing-h2);
  }
`;

// sits over the overlay link, so its tooltip opens on hover
export const Interactive = styled.span`
  position: relative;
  z-index: 2;
  display: inline-flex;
  cursor: default;
`;

// over the overlay link; clicks on empty space still reach the link
const aboveOverlayCss = `
  position: relative;
  z-index: 2;
  pointer-events: none;

  & a,
  & button,
  & [tabindex] {
    pointer-events: auto;
  }
`;

export const CardStats = styled(Stack)`
  ${aboveOverlayCss}
`;

export const CardStatItem = styled(StatItem)`
  && {
    flex: 0 1 auto;
    gap: 0;
  }
`;

export const CardDataList = styled(DataList)`
  && {
    gap: var(--lido-app-ui-space-8);
    ${aboveOverlayCss}
  }
`;

// keeps the stale APY tooltip trigger above the overlay link
export const StatValueTrigger = styled(Interactive)`
  display: block;
`;

export const CardActionSlot = styled.div`
  ${aboveOverlayCss}
`;

// takes the CTA's place while the region is unchecked or locked
export const CardGeoNotice = styled(GeoNotice)`
  ${aboveOverlayCss}
`;

export const CardCtaButton = styled(Button)`
  ${MOBILE_MEDIA} {
    && {
      width: 100%;
    }
  }
`;

export const CardWarning = styled.div`
  ${aboveOverlayCss}

  // the warning element often renders nothing; then skip the extra gap
  &:empty {
    display: none;
  }
`;

// the rings overflow behind the text, so the visual sits under the content
export const CardVisual = styled(VaultVisual)`
  flex: 0 0 ${ICON_SIZE}px;
  align-self: stretch;
  min-height: ${ICON_SIZE}px;
  z-index: -1;

  ${MOBILE_MEDIA} {
    flex-basis: auto;
    height: ${ICON_SIZE_MOBILE}px;
    min-height: 0;
    // the rings end at the bottom edge of the visual
    overflow: hidden;
  }
`;
