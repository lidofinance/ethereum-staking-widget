import styled, { css, keyframes } from 'styled-components';
import { Card, Typography, downQuery } from '@lidofinance/lido-app-ui';

const MOBILE = downQuery('sm');

const fadeIn = keyframes`
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
`;

const collapseTransition = css`
  transition-duration: var(--lido-app-ui-duration-base);
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const SmartSuggestCard = styled(Card)`
  && {
    border: 3px solid transparent;
    /* Gradient border: the first layer fills the inner area, the second shows only under the border */
    background:
      linear-gradient(
          var(--lido-app-ui-color-background-surface),
          var(--lido-app-ui-color-background-surface)
        )
        padding-box,
      linear-gradient(
          90deg,
          rgba(232, 192, 216, 0.9) 0%,
          rgba(201, 172, 255, 0.9) 25%,
          rgba(140, 157, 253, 0.9) 75%,
          rgba(157, 249, 249, 0.9) 100%
        )
        border-box;
    font-family: var(--lido-app-ui-font-family);
    color: var(--lido-app-ui-color-text-default);
    animation: ${fadeIn} 250ms ease-out;

    @media (prefers-reduced-motion: reduce) {
      animation: none;
    }
  }
`;

// The collapsed block is lower: its vertical padding is 12px
export const Body = styled.div<{ $isOpen: boolean }>`
  --local-pad-v: ${({ $isOpen }) =>
    $isOpen ? 'var(--lido-app-ui-space-20)' : 'var(--lido-app-ui-space-12)'};
  --local-pad-h: var(--lido-app-ui-space-24);

  display: flex;
  flex-direction: column;
  padding: var(--local-pad-v) var(--local-pad-h);
  transition-property: padding;
  ${collapseTransition}

  @media ${MOBILE} {
    --local-pad-v: ${({ $isOpen }) =>
      $isOpen ? 'var(--lido-app-ui-space-16)' : 'var(--lido-app-ui-space-12)'};
    --local-pad-h: var(--lido-app-ui-space-16);
  }
`;

// On mobile the collapsed total moves under the title
export const Header = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  grid-template-areas: 'title total toggle';
  align-items: center;
  column-gap: var(--lido-app-ui-space-16);

  @media ${MOBILE} {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      'title toggle'
      'total total';
    row-gap: var(--lido-app-ui-space-4);
  }
`;

export const Title = styled.div`
  grid-area: title;
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-8);
  min-width: 0;

  svg {
    flex-shrink: 0;
  }
`;

export const CollapsedTotal = styled.div`
  grid-area: total;
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-4);
  white-space: nowrap;
`;

export const ToggleSlot = styled.div`
  grid-area: toggle;
  display: flex;
`;

export const GradientAmount = styled(Typography)`
  && {
    background: linear-gradient(90deg, #9a46f4 0%, #4f62fa 100%);
    background-clip: text;
    -webkit-background-clip: text;
    color: transparent;
  }
`;

export const Collapse = styled.div<{ $isOpen: boolean }>`
  display: grid;
  grid-template-rows: ${({ $isOpen }) => ($isOpen ? '1fr' : '0fr')};
  visibility: ${({ $isOpen }) => ($isOpen ? 'visible' : 'hidden')};
  transition-property: grid-template-rows, visibility;
  transition-delay: 0s, ${({ $isOpen }) => ($isOpen ? '0s' : '200ms')};
  ${collapseTransition}
`;

export const CollapseInner = styled.div`
  min-height: 0;
  overflow: hidden;
`;

export const Content = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-8);
  padding-top: var(--lido-app-ui-space-8);
`;

export const TotalRow = styled.div`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-4);
`;

// The 16px info icon sits in a 24px box
export const HintSlot = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
`;

export const Rows = styled.div`
  display: flex;
  flex-direction: column;
`;

export const Row = styled.div`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-16);
  box-sizing: border-box;
  min-height: 56px;
  padding: var(--lido-app-ui-space-6) 0;

  @media ${MOBILE} {
    gap: var(--lido-app-ui-space-8);
    min-height: 60px;
  }
`;

export const TokenCell = styled.div`
  display: flex;
  flex: 1 1 0;
  align-items: center;
  gap: var(--lido-app-ui-space-8);
  min-width: 0;
  white-space: nowrap;

  & > svg {
    flex-shrink: 0;
    width: 24px;
    height: 24px;
  }
`;

// Two columns on desktop. On mobile APY and yield stack in small text.
export const Metrics = styled.div`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-16);
  font-size: var(--lido-app-ui-font-size-label);
  font-weight: var(--lido-app-ui-font-weight-semibold);
  line-height: var(--lido-app-ui-line-height-label);
  letter-spacing: var(--lido-app-ui-letter-spacing-label);
  white-space: nowrap;

  & > :first-child {
    min-width: 80px;
  }

  & > :last-child {
    min-width: 128px;
  }

  @media ${MOBILE} {
    flex-direction: column;
    align-items: flex-start;
    gap: 0;
    min-width: 96px;
    font-size: var(--lido-app-ui-font-size-tooltip);
    font-weight: var(--lido-app-ui-font-weight-regular);
    line-height: var(--lido-app-ui-line-height-description);
    letter-spacing: var(--lido-app-ui-letter-spacing-tooltip);

    & > :first-child,
    & > :last-child {
      min-width: 0;
    }
  }
`;
