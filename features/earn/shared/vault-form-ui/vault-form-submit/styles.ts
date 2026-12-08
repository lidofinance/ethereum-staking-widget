import styled from 'styled-components';
import { Tooltip } from '@lidofinance/lido-app-ui';

export const SubmitSection = styled.div`
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--lido-app-ui-space-12);
`;

export const TooltipAnchor = styled(Tooltip)`
  display: block;
  width: 100%;
`;

export const Note = styled.span`
  display: inline-flex;
  align-self: center;
  align-items: center;
  gap: var(--lido-app-ui-space-4);
  color: var(--lido-app-ui-color-text-tertiary);

  & > svg {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
  }
`;
