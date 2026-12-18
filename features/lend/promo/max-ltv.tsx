import { IconInfo } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { resolveLendDeployment } from 'modules/lend/deployments';
import { safeLltv } from 'modules/lend/math';

import { wadPercent } from '../display';
import type { LendMarketId } from '../routing/pages';
import { Hint, LtvBadge } from './styles';

export const MaxLtv = ({ id }: { id: LendMarketId }) => {
  const market = resolveLendDeployment(
    config.defaultChain,
    config.lendDeployment,
  )?.markets.find((item) => item.id === id);
  if (!market) return null;
  const maxLtv = wadPercent(safeLltv(market));
  return (
    <Hint
      tabIndex={0}
      aria-label={`Max LTV: ${maxLtv}`}
      width={289}
      position="bottom-right"
      content={
        <>
          Max LTV: {maxLtv}
          <br />
          The maximum you can borrow against your collateral. Liquidation
          threshold is set at {wadPercent(market.lltv)}, leaving a safety margin
          to protect your position.
        </>
      }
    >
      <LtvBadge variant="info" dataTestId={{ root: 'max-ltv' }}>
        {maxLtv}
        <IconInfo width={16} height={16} aria-hidden="true" />
      </LtvBadge>
    </Hint>
  );
};
