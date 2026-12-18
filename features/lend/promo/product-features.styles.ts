import styled from 'styled-components';
import { Badge } from '@lidofinance/lido-app-ui';

import { mobile, stacked, tablet } from '../styles';

export const List = styled.aside`
  display: flex;
  flex-direction: column;
  gap: 16px;
  @media ${stacked} {
    order: -1;
    flex-direction: row;
  }
  @media ${tablet} {
    gap: 24px;
  }
  @media ${mobile} {
    gap: 16px;
  }
`;

export const Feature = styled.div`
  display: flex;
  align-items: flex-start;
  flex-direction: column;
  gap: 12px;
  padding: 23px;
  border: 1px solid color-mix(in srgb, currentColor 10%, transparent);
  border-radius: 20px;
  min-width: 0;
  p {
    letter-spacing: -0.14px;
  }
  @media ${stacked} {
    flex: 1 1 0;
  }
  @media ${tablet} {
    padding: 0;
    border: none;
    text-align: center;
    align-items: center;
    gap: 8px;
    p:last-child {
      display: none;
    }
  }
  @media ${mobile} {
    p:first-child {
      font-size: 14px;
      line-height: 20px;
    }
  }
`;

export const Pill = styled(Badge)`
  && {
    height: 36px;
    gap: 4px;
    border: none;
    background: color-mix(in srgb, currentColor 4%, transparent);
    font-weight: 400;
  }
`;

export const Pills = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  img {
    object-fit: contain;
    object-position: left;
  }
  @media ${tablet} {
    padding-inline: 20px;
    align-self: stretch;
  }
`;
