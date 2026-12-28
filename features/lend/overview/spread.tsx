import {
  InfoTooltip,
  Skeleton,
  Stack,
  Typography,
} from '@lidofinance/lido-app-ui';

import { WAD, aprToApy, getApySpread } from 'modules/lend';
import { useLidoApr } from 'shared/hooks/useLidoApr';

import { LEND_MARKET_CONTENT } from '../consts';
import { formatPlainPercent, formatRatePercent } from '../utils/format';

import type { LendMarketId } from '../routing/pages';

type SpreadProps = {
  marketId: LendMarketId;
  borrowApy: number | undefined;
} & (
  | { kind: 'netApy' }
  // the borrow cost is spread over the collateral by the position's LTV
  | { kind: 'carrySpread'; ltv: bigint | undefined }
);

const SPREAD_LABELS = { netApy: 'Net APY', carrySpread: 'Carry spread' };

type SpreadValueProps = SpreadProps & {
  // the collateral's own yield; none for a collateral without a source
  intrinsicApy: number | undefined;
  isLoading: boolean;
};

const SpreadValue = (props: SpreadValueProps) => {
  const { marketId, kind, borrowApy, intrinsicApy, isLoading } = props;
  const { collateralSymbol } = LEND_MARKET_CONTENT[marketId];
  const label = SPREAD_LABELS[kind];
  const spread = getApySpread(
    intrinsicApy,
    borrowApy,
    props.kind === 'netApy' ? WAD : props.ltv,
  );
  // the sign of what is shown, so "-0.00%" has no colour
  const shownSpread = Number(spread?.toFixed(2));
  const color = !shownSpread
    ? undefined
    : shownSpread > 0
      ? 'success'
      : 'error';

  return (
    <Stack as="span" direction="row" align="center" gap={4} inline>
      {isLoading ? (
        <Skeleton width={36} aria-label={`Loading ${label}`} />
      ) : (
        <Typography as="span" variant="inherit" color={color}>
          {formatPlainPercent(spread)}
        </Typography>
      )}
      <InfoTooltip
        aria-label={`About ${label}`}
        width={289}
        content={
          <>
            {kind === 'netApy' ? (
              <>
                Spread between the collateral’s intrinsic APY and the borrow
                rate.
                <br />
                Net APY = {collateralSymbol} Intrinsic APY − Borrow APY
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
            {collateralSymbol} Intrinsic APY: {formatRatePercent(intrinsicApy)}
            <br />
            Borrow APY: {formatRatePercent(borrowApy)}
            <br />
            {label}: {kind === 'carrySpread' && shownSpread > 0 && '+'}
            {formatPlainPercent(spread)}
          </>
        }
      />
    </Stack>
  );
};

// stETH collateral earns the Lido staking yield
const StEthSpread = (props: SpreadProps) => {
  const lidoApr = useLidoApr();

  return (
    <SpreadValue
      {...props}
      intrinsicApy={aprToApy(lidoApr.data?.data.smaApr)}
      isLoading={lidoApr.isLoading}
    />
  );
};

/** the collateral yield against the borrow cost */
export const Spread = (props: SpreadProps) =>
  props.marketId === 'eth' ? (
    <StEthSpread {...props} />
  ) : (
    <SpreadValue {...props} intrinsicApy={undefined} isLoading={false} />
  );
