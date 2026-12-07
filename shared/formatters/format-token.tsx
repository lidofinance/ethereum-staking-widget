import { Tooltip, TooltipProps } from '@lidofinance/lido-ui';

import { DATA_UNAVAILABLE } from 'consts/text';
import { Component } from 'types';
import { FormatBalanceArgs, useFormattedBalance } from 'utils';

import { getShortenedNumber } from './utils';

export type FormatTokenProps = FormatBalanceArgs & {
  /** omitted: the bare amount, e.g. under a label that names the token */
  symbol?: string;
  amount?: bigint | null;
  approx?: boolean;
  showAmountTip?: boolean;
  tooltipPlacement?: TooltipProps['placement'];
  fallback?: string;
  decimals?: number;
  shortened?: boolean;
};
export type FormatTokenComponent = Component<'span', FormatTokenProps>;

export const FormatToken: FormatTokenComponent = ({
  amount,
  symbol,
  approx,
  maxDecimalDigits = 4,
  maxTotalLength = 15,
  showAmountTip = true,
  tooltipPlacement = 'topRight',
  trimEllipsis,
  fallback = DATA_UNAVAILABLE,
  adaptiveDecimals,
  decimals,
  shortened = false,
  ...rest
}) => {
  const { actual, isTrimmed, trimmed } = useFormattedBalance(
    amount != null ? amount : undefined,
    {
      maxDecimalDigits,
      maxTotalLength,
      trimEllipsis,
      adaptiveDecimals,
      decimals,
    },
  );

  if (amount == null) return <span {...rest}>{fallback}</span>;

  const showTooltip = showAmountTip && isTrimmed;

  // we show prefix for non zero amount and if we need to show Tooltip Amount
  // overridden by explicitly set approx
  const prefix = amount !== 0n && approx ? '≈ ' : '';

  const body = (
    <span {...rest}>
      {prefix}
      {shortened ? getShortenedNumber(Number(trimmed), fallback) : trimmed}
      {symbol && <>&nbsp;{symbol}</>}
    </span>
  );

  if (showTooltip) {
    return (
      <Tooltip
        placement={tooltipPlacement}
        title={
          <span>
            {actual}
            {symbol && <>&nbsp;{symbol}</>}
          </span>
        }
      >
        {body}
      </Tooltip>
    );
  }

  return body;
};
