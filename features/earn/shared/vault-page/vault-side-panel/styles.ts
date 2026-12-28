import { Card, SegmentedControl, Stack } from '@lidofinance/lido-app-ui';
import styled from 'styled-components';

export const PanelCard = styled(Card)`
  && {
    position: relative;
    isolation: isolate;
  }
`;

export const GlowWrapper = styled.span`
  position: absolute;
  top: -189px;
  right: -236px;
  z-index: -1;
  display: flex;
  transform: rotate(8.48deg);
  pointer-events: none;
`;

// the glow of the panel shows through the track
export const ActionSwitcher = styled(SegmentedControl)`
  && {
    background-color: var(--lido-app-ui-color-tint-neutral);
  }
`;

export const PositionBox = styled(Stack)`
  overflow: hidden;
  border: 1px solid var(--lido-app-ui-color-border-default);
  border-radius: var(--lido-app-ui-border-radius-md);
  background: var(--lido-app-ui-color-background-surface);
`;

export const PositionRow = styled(Stack)`
  padding: var(--lido-app-ui-space-12) var(--lido-app-ui-space-16);
`;
