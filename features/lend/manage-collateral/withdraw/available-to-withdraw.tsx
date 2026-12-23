import { formatUnits } from 'viem';
import { Slider } from '@lidofinance/lido-app-ui';

import { FormatToken } from 'shared/formatters';

import { roundAmountUp } from '../../utils/round-amount';
import {
  SHOWN_AMOUNT_DIGITS,
  SLIDER_STEPS,
  getSliderAmount,
  getSliderPosition,
} from './withdraw-slider';

import type { ReactNode } from 'react';
import type { WithdrawRange } from './withdraw-amounts';

type AvailableToWithdrawProps = {
  range: WithdrawRange;
  amount: bigint | null;
  symbol: string;
  decimals: number;
  /** the amount is outside of the range */
  hasError: boolean;
  isDisabled: boolean;
  /** what the limit is made of */
  tooltip: ReactNode;
  onAmountChange: (amount: bigint | null) => void;
};

/** the amount between the least and the most the position lets out */
export const AvailableToWithdraw = ({
  range,
  amount,
  symbol,
  decimals,
  hasError,
  isDisabled,
  tooltip,
  onAmountChange,
}: AvailableToWithdrawProps) => {
  // rounded up: an amount typed from the shown minimum passes
  const shownMin = roundAmountUp(range.min, decimals, SHOWN_AMOUNT_DIGITS);

  return (
    <Slider
      label="Available to withdraw"
      tooltip={tooltip}
      min={0}
      max={SLIDER_STEPS}
      step={1}
      value={getSliderPosition(amount, range)}
      error={hasError}
      disabled={isDisabled || range.max === 0n}
      // the position of the slider is in steps, not in tokens
      aria-valuetext={`${formatUnits(amount ?? 0n, decimals)} ${symbol}`}
      onChange={(event) =>
        onAmountChange(
          getSliderAmount(Number(event.target.value), range, decimals),
        )
      }
      minLabel={
        <>
          Min{' '}
          <FormatToken
            amount={shownMin > range.max ? range.max : shownMin}
            symbol={symbol}
            decimals={decimals}
          />
        </>
      }
      maxLabel={
        <>
          Max{' '}
          <FormatToken amount={range.max} symbol={symbol} decimals={decimals} />
        </>
      }
      dataTestId={{ input: 'lend-withdraw-collateral-slider' }}
    />
  );
};
