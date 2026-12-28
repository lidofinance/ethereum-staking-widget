import { Badge, IconInfo, Stack, Tooltip } from '@lidofinance/lido-app-ui';

import { LockCircleIcon } from 'assets/lend';
import { config } from 'config';
import { FormatToken } from 'shared/formatters';

import { LEND_DATA_UNAVAILABLE } from '../utils/format';

import styles from './overview.module.css';

import type { LendCollateralBuckets, LendPositionSnapshot } from 'modules/lend';

type CollateralStatusKind = 'active' | 'maturing' | 'nonMaturing';

const COLLATERAL_STATUSES: Record<
  CollateralStatusKind,
  { label: string; text: string }
> = {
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

const getCollateralStatus = ({
  activating,
  dust,
}: LendCollateralBuckets): CollateralStatusKind => {
  if (activating > 0n) return 'maturing';
  return dust > 0n ? 'nonMaturing' : 'active';
};

const formatUnlockTime = (unlockTime: bigint) =>
  new Date(Number(unlockTime) * 1000).toLocaleString(config.LOCALE, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'shortOffset',
  });

type CollateralRowProps = {
  title: string;
  amount: bigint;
  decimals: number;
  // the part the row is about; none for the active and the total rows
  status?: CollateralStatusKind;
  isLocked?: boolean;
  caption?: string;
};

const CollateralRow = ({
  title,
  amount,
  decimals,
  status,
  isLocked,
  caption,
}: CollateralRowProps) => (
  <Stack
    direction="row"
    align="start"
    justify="between"
    gap={12}
    className={styles.collateralRow}
  >
    <Stack gap={0}>
      <Stack direction="row" align="center" gap={4}>
        {isLocked && (
          <LockCircleIcon width={16} height={16} aria-hidden="true" />
        )}
        {title}
      </Stack>
      {caption && <span className={styles.collateralCaption}>{caption}</span>}
    </Stack>
    <FormatToken
      fallback={LEND_DATA_UNAVAILABLE}
      className={styles.collateralAmount}
      data-status={status}
      amount={amount}
      decimals={decimals}
      showAmountTip={false}
    />
  </Stack>
);

type CollateralStatusProps = {
  position: LendPositionSnapshot;
  collateralDecimals: number;
};

/** how much of the collateral can back a borrow, as a badge with the parts */
export const CollateralStatus = ({
  position,
  collateralDecimals,
}: CollateralStatusProps) => {
  const { buckets, collateral, banned } = position;
  if (!buckets) return null;

  const { active, activating, dust, unlockTime } = buckets;
  const status = getCollateralStatus(buckets);
  const { label, text } = COLLATERAL_STATUSES[status];
  // a banned account's lot never matures
  const hasExpectedTime =
    activating > 0n && banned === false && unlockTime > 0n;
  const isLocked = activating > 0n && dust > 0n;

  return (
    <Tooltip
      className={styles.collateralStatusTooltip}
      tabIndex={0}
      position="bottom-right"
      width={status === 'active' ? 222 : 289}
      content={
        <Stack gap={8}>
          {text}
          {status !== 'active' && (
            <>
              <CollateralRow
                title="Active collateral"
                amount={active}
                decimals={collateralDecimals}
              />
              {activating > 0n && (
                <CollateralRow
                  title="Maturing collateral"
                  amount={activating}
                  decimals={collateralDecimals}
                  status="maturing"
                  isLocked={isLocked}
                  caption={
                    hasExpectedTime
                      ? `Expected by ${formatUnlockTime(unlockTime)}`
                      : undefined
                  }
                />
              )}
              {dust > 0n && (
                <CollateralRow
                  title="Non-maturing collateral"
                  amount={dust}
                  decimals={collateralDecimals}
                  status="nonMaturing"
                  isLocked={isLocked}
                />
              )}
              <CollateralRow
                title="Total collateral"
                amount={collateral}
                decimals={collateralDecimals}
              />
            </>
          )}
        </Stack>
      }
    >
      <Badge className={styles.collateralStatus} data-status={status}>
        <Stack as="span" inline align="center" direction="row" gap={4}>
          {label}
          <IconInfo width={16} height={16} aria-hidden="true" />
        </Stack>
      </Badge>
    </Tooltip>
  );
};
