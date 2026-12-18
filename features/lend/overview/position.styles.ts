import styled from 'styled-components';
import { Badge, InfoTooltip, Stack, Tooltip } from '@lidofinance/lido-app-ui';
import { tablet } from '../styles';

export const BalanceRow = styled.div`
  display: flex;
  width: 100%;
  font-family: var(--lido-app-ui-font-family);
  letter-spacing: -0.14px;
  & + & {
    border-top: 1px solid rgb(255 255 255 / 10%);
  }
  @media ${tablet} {
    flex-direction: column;
  }
`;

export const Column = styled.div`
  display: flex;
  flex: 1 0 0;
  flex-direction: column;
  min-width: 0;
  gap: 4px;
  padding: 24px 40px;
  & + & {
    border-left: 1px solid rgb(255 255 255 / 10%);
  }
  @media ${tablet} {
    flex: 0 0 auto;
    padding-inline: 32px;
    & + & {
      border-left: none;
      border-top: 1px solid rgb(255 255 255 / 10%);
    }
  }
`;

export const Label = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  color: rgb(255 255 255 / 60%);
  font-size: 14px;
  line-height: 24px;
  font-weight: 600;
`;

export const AmountRow = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 6px;
  flex-wrap: wrap;
  font-weight: 500;
  font-size: 24px;
  line-height: 36px;
  overflow-wrap: anywhere;
  small {
    padding-bottom: 4px;
    font-size: 12px;
    font-weight: 400;
    line-height: 20px;
    color: rgb(255 255 255 / 60%);
  }
`;

export const HealthRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  line-height: 20px;
  font-weight: 600;
  & + & {
    margin-top: 2px;
  }
  &:nth-child(2) {
    margin-top: 6px;
  }
  > span:first-child {
    color: rgb(255 255 255 / 60%);
    font-weight: 400;
  }
`;

export const ImportToken = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0;
  border: none;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
  &:hover,
  &[aria-busy='true'] {
    opacity: 0.7;
  }
`;

export const Status = styled(Badge)`
  && {
    padding: 2px 8px;
    height: 24px;
    border-radius: 8px;
    border: 0;
    font-size: 12px;
    font-weight: 600;
    line-height: 20px;
    letter-spacing: -0.14px;
    gap: 4px;
  }
`;

export const healthColors = {
  Safe: '#70d3bc',
  Moderate: '#fcbe66',
  Risky: '#f00a38',
};

export const collateralColors = {
  active: { color: '#70d3bc', background: '#074939' },
  maturing: { color: '#fcbe66', background: '#643a00' },
  nonMaturing: { color: '#939eff', background: '#1e2566' },
};

export const CollateralRow = styled(Stack)`
  font-size: 12px;
  line-height: 20px;
  font-weight: 600;
`;

export const Caption = styled.span`
  font-weight: 400;
  font-size: 10px;
  line-height: 16px;
  color: rgba(255, 255, 255, 0.6);
`;

export const StatusTooltip = styled(Tooltip)`
  margin-left: auto;
`;

export const Rate = styled(Stack)`
  font-weight: 600;
  font-size: 14px;
  line-height: 24px;
`;

export const RateValue = styled.span`
  color: #70d3bc;
`;

export const RateInfo = styled(InfoTooltip)`
  && {
    width: 20px;
    height: 20px;
  }
`;
