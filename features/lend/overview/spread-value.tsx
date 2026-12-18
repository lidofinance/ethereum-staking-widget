import {
  InfoTooltip,
  Skeleton,
  Stack,
  Typography,
} from '@lidofinance/lido-app-ui';

import { WAD, apySpread } from 'modules/lend/math';

import { marketTokens, percent, ratePercent } from '../display';
import type { LendMarketId } from '../routing/pages';

export type SpreadProps = {
  id: LendMarketId;
  borrow: number | undefined;
} & ({ label: 'Net APY' } | { label: 'Carry spread'; ltv: bigint | undefined });

export const SpreadValue = (
  props: SpreadProps & { intrinsic?: number; loading?: boolean },
) => {
  const { label, borrow, intrinsic } = props;
  const { collateral } = marketTokens(props.id);
  const net = props.label === 'Net APY';
  const value = apySpread(intrinsic, borrow, net ? WAD : props.ltv);
  const shown = Number(value?.toFixed(2));
  const color = !shown ? undefined : shown > 0 ? 'success' : 'error';
  return (
    <Stack as="span" direction="row" align="center" gap={4} inline>
      {props.loading ? (
        <Skeleton
          width={36}
          aria-label={net ? 'Loading Net APY' : 'Loading carry spread'}
        />
      ) : (
        <Typography as="span" variant="inherit" color={color}>
          {percent(value)}
        </Typography>
      )}
      <InfoTooltip
        aria-label={net ? 'About Net APY' : 'About carry spread'}
        width={289}
        content={
          <>
            {net ? (
              <>
                Spread between the collateral’s intrinsic APY and the borrow
                rate.
                <br />
                Net APY = {collateral} Intrinsic APY − Borrow APY
              </>
            ) : (
              <>
                How much your position actually earns per year, relative to your
                collateral. Your collateral earns its intrinsic APY, while
                interest on your debt is spread across the collateral in
                proportion to your LTV. The more you borrow, the bigger the
                share of the yield that goes to borrowing costs.
                <br />
                Intrinsic APY − LTV × Borrow APY
              </>
            )}
            <br />
            {collateral} Intrinsic APY: {ratePercent(intrinsic)}
            <br />
            Borrow APY: {ratePercent(borrow)}
            <br />
            {label}: {!net && shown > 0 && '+'}
            {percent(value)}
          </>
        }
      />
    </Stack>
  );
};
