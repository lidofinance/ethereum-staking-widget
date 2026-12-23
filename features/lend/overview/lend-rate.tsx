import { InfoTooltip, Stack } from '@lidofinance/lido-app-ui';

import { formatRatePercent, formatWadPercent } from '../utils/format';

import styles from './overview.module.css';

import type { LendMarketSnapshot } from 'modules/lend';

type LendRateProps = { snapshot: LendMarketSnapshot };

/** the lender's APY with its split into the gross rate and the market fee */
export const LendRate = ({ snapshot }: LendRateProps) => {
  const supplyApy = formatRatePercent(snapshot.rates?.supplyApy);

  return (
    <Stack
      as="span"
      direction="row"
      inline
      align="center"
      gap={4}
      className={styles.lendRate}
    >
      Lend APY <span className={styles.lendRateValue}>{supplyApy}</span>
      <InfoTooltip
        aria-label="About Lend APY"
        size="xl"
        width={289}
        content={
          <>
            Lend APY shows the annual return you get on your deposit. It comes
            from interest paid by borrowers, minus the market fee. The fee is
            taken out before interest compounds, so Lend APY ends up slightly
            lower than a simple subtraction would suggest.
            <br />
            Rewards rate: {formatRatePercent(snapshot.rates?.grossSupplyApy)}
            <br />
            Market fee: {formatWadPercent(snapshot.fee)}
            <br />
            Lend APY: {supplyApy}
          </>
        }
      />
    </Stack>
  );
};
