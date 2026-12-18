import styled from 'styled-components';

import { LocalLink } from 'shared/components/local-link';
import { mobile, stacked, tablet } from '../styles';

export const Header = styled.header`
  text-align: center;
  h1 {
    font-size: 42px;
    font-weight: 400;
    line-height: 58px;
    letter-spacing: -1.26px;
    margin: 0;
  }
  p {
    max-width: 625px;
    margin: 8px auto 0;
    line-height: 24px;
    letter-spacing: -0.14px;
  }
  @media ${mobile} {
    padding-inline: 20px;
    h1 {
      font-size: 28px;
      line-height: 38px;
      letter-spacing: -0.84px;
    }
  }
`;

export const Markets = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 32px;
  align-items: start;
  @media ${stacked} {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Stats = styled.div`
  display: flex;
  align-items: center;
  width: 100%;
  gap: 16px;
  @media ${tablet} {
    flex-wrap: wrap;
    gap: 24px;
  }
`;

export const Metrics = styled.div`
  display: flex;
  flex: 1 0 0;
  gap: 16px;
  min-width: 0;
  @media ${tablet} {
    flex-basis: 100%;
  }
  @media ${mobile} {
    flex-direction: column;
  }
`;

export const Metric = styled.div`
  display: flex;
  flex: 1 0 0;
  min-width: 0;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  line-height: 22px;
  font-weight: 400;
  letter-spacing: -0.14px;
  @media ${mobile} {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
`;

export const Value = styled.span`
  display: inline-flex;
  min-height: 34px;
  align-items: center;
  gap: 6px;
  font-weight: 500;
  font-size: 24px;
  line-height: 34px;
  letter-spacing: -0.74px;
  color: white;
  white-space: nowrap;
  [tabindex] {
    position: relative;
    z-index: 1;
  }
`;

export const MarketLink = styled(LocalLink)`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 40px;
  color: #0c0c0d;
  background: white;
  span {
    display: none;
  }
  &::after {
    content: '';
    position: absolute;
    inset: 0;
  }
  @media ${tablet} {
    width: 100%;
    height: 52px;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.14px;
    span {
      display: block;
    }
    svg {
      display: none;
    }
  }
`;

export const Interactive = styled.div`
  position: relative;
  z-index: 1;
`;
