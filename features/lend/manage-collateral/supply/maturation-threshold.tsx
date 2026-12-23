import { useId } from 'react';
import { InfoTooltip, ProgressBar, Stack } from '@lidofinance/lido-app-ui';

import { FormatToken } from 'shared/formatters';

import { LEND_DATA_UNAVAILABLE } from '../../utils/format';
import { roundAmountUp } from '../../utils/round-amount';

import type { MaturationProgress, MaturationState } from './supply-amounts';

const BAR_COLORS: Record<MaturationState, string> = {
  empty: 'neutral',
  blocked: 'error',
  reached: 'success',
  allowed: 'active',
};

// the digits a token amount is shown with
const SHOWN_DIGITS = 4;

type MaturationThresholdProps = {
  progress: MaturationProgress;
  symbol: string;
  decimals: number;
};

/** how much of the amount from which collateral starts to mature is supplied */
export const MaturationThreshold = ({
  progress: { value, threshold, ratio, state },
  symbol,
  decimals,
}: MaturationThresholdProps) => {
  const titleId = useId();

  return (
    <Stack gap={8} data-testid="lend-maturation-threshold" data-state={state}>
      <Stack direction="row" align="center" justify="between" gap={12}>
        <Stack as="span" direction="row" align="center" gap={4} inline>
          <span id={titleId}>Maturation threshold</span>
          <InfoTooltip
            aria-label="About the maturation threshold"
            tone="tertiary"
            content="The maturity threshold is the minimum collateral required to start maturing. Until it’s reached, your collateral remains unmatured. If you already have not matured collateral, your next supply must bring the total amount up to the maturity threshold."
          />
        </Stack>
        <span>
          <FormatToken
            fallback={LEND_DATA_UNAVAILABLE}
            amount={value}
            decimals={decimals}
          />
          {' / '}
          <FormatToken
            fallback={LEND_DATA_UNAVAILABLE}
            // rounded up: an amount typed from the shown threshold reaches it
            amount={
              threshold === undefined
                ? undefined
                : roundAmountUp(threshold, decimals, SHOWN_DIGITS)
            }
            symbol={symbol}
            decimals={decimals}
          />
        </span>
      </Stack>
      <ProgressBar
        aria-labelledby={titleId}
        max={1}
        segments={[{ value: ratio, color: BAR_COLORS[state] }]}
      />
    </Stack>
  );
};
