import styled from 'styled-components';
import { Tag } from '@lidofinance/lido-app-ui';

export const Plot = styled.div`
  position: relative;
  height: 100%;
  font-family: var(--lido-app-ui-font-family);
  color: var(--lido-app-ui-color-text-tertiary);
  font-size: 12px;
  line-height: 16px;
  letter-spacing: -0.14px;
  pointer-events: none;
  span {
    z-index: 1;
  }
`;

export const ChartCanvas = styled.div`
  height: 100%;
`;

export const ChartTag = styled(Tag)`
  position: absolute;
  > span {
    padding-inline: 0;
  }
`;

export const Layer = styled.div`
  position: absolute;
  inset: 0 56px 34px 0;
`;

export const Marker = styled.div<{ $current?: boolean }>`
  position: absolute;
  height: 100%;
  > span {
    max-width: none;
    width: max-content;
  }
  border-left: 1px dashed
    ${({ $current }) => ($current ? 'var(--lido-app-ui-color-text-success)' : 'var(--lido-app-ui-color-text-default)')};
`;

export const Cap = styled.div`
  position: absolute;
  width: 100%;
  border-top: 1px dashed var(--lido-app-ui-color-text-info);
`;

export const AxisLabel = styled.span`
  position: absolute;
  top: 225px;
`;

export const TargetLabel = styled(AxisLabel)`
  transform: translateX(-50%);
`;
