import { Badge, IconInfo, Tooltip } from '@lidofinance/lido-app-ui';

import { getActiveLendDeployment, safeLltv } from 'modules/lend';

import { formatWadPercent } from '../utils/format';

import styles from './promo.module.css';

import type { LendMarketId } from '../routing/pages';

type MaxLtvProps = { marketId: LendMarketId };

/** the market's max LTV as a badge that explains the margin to liquidation */
export const MaxLtv = ({ marketId }: MaxLtvProps) => {
  const market = getActiveLendDeployment()?.markets.find(
    ({ id }) => id === marketId,
  );
  if (!market) return null;
  const maxLtv = formatWadPercent(safeLltv(market));

  return (
    <Tooltip
      className={styles.hint}
      tabIndex={0}
      aria-label={`Max LTV: ${maxLtv}`}
      width={289}
      position="bottom-right"
      content={
        <>
          Max LTV: {maxLtv}
          <br />
          The maximum you can borrow against your collateral. Liquidation
          threshold is set at {formatWadPercent(market.lltv)}, leaving a safety
          margin to protect your position.
        </>
      }
    >
      <Badge
        className={styles.ltvBadge}
        variant="info"
        dataTestId={{ root: 'max-ltv' }}
      >
        {maxLtv}
        <IconInfo width={16} height={16} aria-hidden="true" />
      </Badge>
    </Tooltip>
  );
};
