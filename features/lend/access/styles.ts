import styled, { css, keyframes } from 'styled-components';

const spin = keyframes`
  to {
    transform: rotate(360deg);
  }
`;

export const Icon = styled.span<{ $loading: boolean }>`
  display: grid;
  flex: 0 0 32px;
  height: 32px;
  place-items: center;
  position: relative;
  border-radius: 50%;
  ${({ $loading }) =>
    $loading
      ? css`
          animation: ${spin} 0.9s linear infinite;
        `
      : css`
          background: var(--lido-app-ui-color-tint-neutral);
        `}
  svg + svg {
    position: absolute;
    top: 18px;
    left: 18px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #1c1c1c;
  }
`;
