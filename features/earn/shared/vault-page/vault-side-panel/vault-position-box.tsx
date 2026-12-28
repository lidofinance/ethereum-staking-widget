import {
  InfoTooltip,
  Skeleton,
  Stack,
  Typography,
} from '@lidofinance/lido-app-ui';

import { FormatPercent } from 'shared/formatters/format-percent';
import { FormatPrice } from 'shared/formatters/format-price';
import { FormatToken } from 'shared/formatters/format-token';
import { getTokenDecimals } from 'utils/token-decimals';

import { PositionBox, PositionRow } from './styles';

import type { ReactNode } from 'react';
import type { VaultPositionSummary } from './types';

type VaultPositionBoxProps = {
  position: VaultPositionSummary;
  apx?: number | null;
  isApxLoading?: boolean;
  // pending and claimable requests, under the position
  requests?: ReactNode;
};

export const VaultPositionBox = ({
  position,
  apx,
  isApxLoading,
  requests,
}: VaultPositionBoxProps) => {
  const hasPosition = !!position.sharesAmount;

  return (
    <PositionBox data-testid="vault-position">
      <PositionRow direction="row" align="center" gap={16}>
        <Stack grow>
          <Stack direction="row" align="center" gap={4}>
            <Typography variant="description" color="secondary">
              Your position
            </Typography>
            {hasPosition && (
              <InfoTooltip
                tone="tertiary"
                // one element: the tooltip lays out each child on its own line
                content={
                  <span>
                    You hold{' '}
                    <FormatToken
                      trimEllipsis
                      showAmountTip={false}
                      amount={position.sharesAmount}
                      symbol={position.sharesSymbol}
                      decimals={getTokenDecimals(position.sharesSymbol)}
                    />
                    . Shown at current conversion rates.
                  </span>
                }
              />
            )}
          </Stack>
          {position.isLoading ? (
            <Skeleton variant="text" width="8em" />
          ) : hasPosition ? (
            <Stack direction="row" align="baseline" columnGap={8} wrap>
              <Typography
                as="span"
                variant="bodyLarge"
                weight="semibold"
                data-testid="my-deposit-value"
              >
                <FormatToken
                  trimEllipsis
                  amount={position.amount}
                  symbol={position.symbol}
                  decimals={getTokenDecimals(position.symbol)}
                />
              </Typography>
              {position.usdAmount != null && (
                <Typography
                  as="span"
                  variant="description"
                  color="secondary"
                  data-testid="my-deposit-usd-value"
                >
                  <FormatPrice amount={position.usdAmount} />
                </Typography>
              )}
            </Stack>
          ) : (
            <Typography
              as="span"
              variant="bodyLarge"
              weight="semibold"
              color="tertiary"
            >
              No position
            </Typography>
          )}
        </Stack>
        <Typography as="span" variant="body" weight="semibold">
          {isApxLoading ? (
            <Skeleton variant="text" width="5em" />
          ) : (
            <>
              <FormatPercent value={apx} decimals="percent" /> APY
            </>
          )}
        </Typography>
      </PositionRow>
      {requests}
    </PositionBox>
  );
};
