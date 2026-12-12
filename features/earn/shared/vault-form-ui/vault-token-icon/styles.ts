import styled from 'styled-components';

const CHAIN_BADGE_SIZE = 12;

// the chain badge sits over the bottom right corner of the token icon
export const IconBox = styled.span<{ $size: number }>`
  display: inline-flex;
  flex-shrink: 0;
  align-items: flex-end;

  & > svg:first-child {
    width: ${({ $size }) => $size}px;
    height: ${({ $size }) => $size}px;
    margin-right: -${CHAIN_BADGE_SIZE}px;
  }

  & > svg + svg {
    width: ${CHAIN_BADGE_SIZE}px;
    height: ${CHAIN_BADGE_SIZE}px;
  }
`;
