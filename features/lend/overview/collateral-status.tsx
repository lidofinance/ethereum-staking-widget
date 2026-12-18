import { IconInfo, Stack } from '@lidofinance/lido-app-ui';

import { LockCircleIcon } from 'assets/lend';

import { formatTokenAmount } from '../format';
import {
  Caption,
  CollateralRow,
  Status,
  StatusTooltip,
  collateralColors,
} from './position.styles';
import type { BalanceProps } from './types';

const collateralStates = {
  active: {
    label: 'Active',
    text: 'All collateral has matured and can now be used to borrow assets.',
  },
  maturing: {
    label: 'Maturing',
    text: 'Part of your collateral is currently maturing. This process may take up to 48 hours, depending on the amount supplied.',
  },
  nonMaturing: {
    label: 'Non-maturing',
    text: 'Part of the collateral is not maturing yet. Reach the maturity threshold with your next supply to start the maturing process.',
  },
};

export const CollateralStatus = ({
  data,
  decimals,
}: {
  data: BalanceProps['data'];
  decimals: number;
}) => {
  const { buckets, collateral, banned } = data;
  if (!buckets) return null;
  const { active, activating, dust, unlockTime } = buckets;
  const state =
    activating > 0n ? 'maturing' : dust > 0n ? 'nonMaturing' : 'active';
  const { label, text } = collateralStates[state];
  const format = (value: bigint) => formatTokenAmount(value, decimals).value;
  const date = new Date(Number(unlockTime) * 1000);
  const expected = activating > 0n && banned === false && date.getTime() > 0;
  const lock =
    activating > 0n && dust > 0n ? (
      <LockCircleIcon width={16} height={16} aria-hidden="true" />
    ) : null;
  const row = (
    title: string,
    amount: bigint,
    tone?: string,
    caption?: string,
  ) => (
    <CollateralRow direction="row" align="start" justify="between" gap={12}>
      <Stack gap={0}>
        <Stack direction="row" align="center" gap={4}>
          {tone && lock}
          {title}
        </Stack>
        {caption && <Caption>{caption}</Caption>}
      </Stack>
      <span style={{ color: tone }}>{format(amount)}</span>
    </CollateralRow>
  );
  const caption = expected
    ? 'Expected by ' +
      date.toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'shortOffset',
      })
    : undefined;
  return (
    <StatusTooltip
      tabIndex={0}
      position="bottom-right"
      width={state === 'active' ? 222 : 289}
      content={
        <Stack gap={8}>
          {text}
          {state !== 'active' && (
            <>
              {row('Active collateral', active)}
              {activating > 0n &&
                row(
                  'Maturing collateral',
                  activating,
                  collateralColors.maturing.color,
                  caption,
                )}
              {dust > 0n &&
                row(
                  'Non-maturing collateral',
                  dust,
                  collateralColors.nonMaturing.color,
                )}
              {row('Total collateral', collateral)}
            </>
          )}
        </Stack>
      }
    >
      <Status style={collateralColors[state]}>
        <Stack as="span" inline align="center" direction="row" gap={4}>
          {label}
          <IconInfo width={16} height={16} />
        </Stack>
      </Status>
    </StatusTooltip>
  );
};
