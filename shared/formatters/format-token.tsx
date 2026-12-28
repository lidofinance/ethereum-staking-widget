import { Tooltip } from '@lidofinance/lido-app-ui';

import { DATA_UNAVAILABLE } from 'consts/text';
import { Component } from 'types';
import { FormatBalanceArgs, useFormattedBalance } from 'utils';

import { getShortenedTokenAmount } from './utils';

// the placement names callers pass, as lido-app-ui positions
const TOOLTIP_POSITIONS = {
  topRight: 'top-end',
  bottomLeft: 'bottom-start',
} as const;

export type FormatTokenProps = FormatBalanceArgs & {
  /** omitted: the bare amount, e.g. under a label that names the token */
  symbol?: string;
  amount?: bigint | null;
  approx?: boolean;
  showAmountTip?: boolean;
  tooltipPlacement?: keyof typeof TOOLTIP_POSITIONS;
  fallback?: string;
  decimals?: number;
  /** "1.2K" for an amount of a thousand and more */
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
      {shortened
        ? getShortenedTokenAmount({ actual, trimmed, fallback })
        : trimmed}
      {symbol && <>&nbsp;{symbol}</>}
    </span>
  );

  if (showTooltip) {
    return (
      <Tooltip
        position={TOOLTIP_POSITIONS[tooltipPlacement]}
        tabIndex={0}
        content={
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
