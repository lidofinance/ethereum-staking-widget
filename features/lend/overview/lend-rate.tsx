import type { MarketSnapshot } from 'modules/lend/reads';

import { ratePercent, wadPercent } from '../display';
import { Rate, RateInfo, RateValue } from './position.styles';

export const LendRate = ({
  snapshot,
  label,
}: {
  snapshot: MarketSnapshot;
  label: 'Lend APY';
}) => (
  <Rate forwardedAs="span" direction="row" inline align="center" gap={4}>
    {label} <RateValue>{ratePercent(snapshot.rates?.supplyApy)}</RateValue>
    <RateInfo
      aria-label="About Lend APY"
      width={289}
      content={
        <>
          Lend APY shows the annual return you get on your deposit. It comes
          from interest paid by borrowers, minus the market fee. The fee is
          taken out before interest compounds, so Lend APY ends up slightly
          lower than a simple subtraction would suggest.
          <br />
          Rewards rate: {ratePercent(snapshot.rates?.grossSupplyApy)}
          <br />
          Market fee: {wadPercent(snapshot.fee)}
          <br />
          Lend APY: {ratePercent(snapshot.rates?.supplyApy)}
        </>
      }
    />
  </Rate>
);
