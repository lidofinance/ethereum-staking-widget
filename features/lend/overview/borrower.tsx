import { InfoTooltip, Stack } from '@lidofinance/lido-app-ui';

import { healthLabel, WAD } from 'modules/lend/math';

import { Amount, marketTokens, usd, wadPercent } from '../display';
import { formatTokenAmount } from '../format';
import { CollateralStatus } from './collateral-status';
import {
  AmountRow,
  BalanceRow,
  Column,
  HealthRow,
  Label,
  healthColors,
} from './position.styles';
import { Spread } from './rates';
import type { BalanceProps } from './types';
import { formatCurrentLtv, formatHealth } from './values';

export const Borrower = ({ data, snapshot, price, id }: BalanceProps) => {
  const { loanDecimals, collateralDecimals, lltv } = snapshot.market;
  const { debtAssets, collateral, healthFactorHundredths, totalValue } = data;
  const { wrappedLoan: loan, collateral: token } = marketTokens(id);
  const level = healthLabel(debtAssets, totalValue, lltv);
  const color = level && healthColors[level];
  const factor = formatHealth(debtAssets, healthFactorHundredths);
  const ltv =
    debtAssets === 0n
      ? 0n
      : debtAssets === undefined || !totalValue
        ? undefined
        : (debtAssets * WAD) / totalValue;

  return (
    <BalanceRow>
      <Column>
        <Label>
          Collateral, {token}
          <CollateralStatus data={data} decimals={collateralDecimals} />
        </Label>
        <AmountRow>
          <Amount
            value={collateral}
            decimals={collateralDecimals}
            symbol={token}
          />
          <small>{usd(totalValue, loanDecimals, price)}</small>
        </AmountRow>
      </Column>
      <Column>
        <Label>Debt, {loan}</Label>
        <AmountRow>
          <Amount value={debtAssets} decimals={loanDecimals} symbol={loan} />
          <small>{usd(debtAssets, loanDecimals, price)}</small>
        </AmountRow>
      </Column>
      <Column>
        <Label>Position health</Label>
        <HealthRow>
          <span>Health factor</span>
          <Stack as="span" direction="row" align="center" gap={4} inline>
            <span style={{ color }}>{factor}</span>
            <InfoTooltip
              aria-label="About health factor"
              position="right"
              tone="tertiary"
              content={
                <Stack gap={8}>
                  <span>
                    Health Factor measures how close your position is to
                    liquidation. <b>Below 1.0, it can be liquidated</b>. Higher
                    number means bigger safety margin.
                  </span>
                  <span>Health Factor = (Collateral × LLTV) / Debt</span>
                  <span>
                    Collateral:{' '}
                    {formatTokenAmount(collateral, collateralDecimals).value}{' '}
                    {token}
                  </span>
                  <span>LLTV: {wadPercent(lltv)}</span>
                  <span>
                    Debt:{' '}
                    {debtAssets === undefined
                      ? '—'
                      : formatTokenAmount(debtAssets, loanDecimals).value}{' '}
                    {loan}
                  </span>
                  <span>
                    Health Factor: {factor}
                    {level && ` (${level})`}
                  </span>
                  <span>
                    All deposited collateral counts here, including collateral
                    still activating. Only active collateral raises your borrow
                    limit — any deposit protects your position from liquidation
                    immediately.
                  </span>
                </Stack>
              }
            />
          </Stack>
        </HealthRow>
        <HealthRow>
          <span>Current LTV</span>
          <span style={{ color }}>{formatCurrentLtv(ltv)}</span>
        </HealthRow>
        <HealthRow>
          <span>Carry spread</span>
          <Spread
            id={id}
            label="Carry spread"
            borrow={snapshot.rates?.borrowApy}
            ltv={ltv}
          />
        </HealthRow>
      </Column>
    </BalanceRow>
  );
};
