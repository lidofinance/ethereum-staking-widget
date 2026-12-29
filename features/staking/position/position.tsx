import { BodyLarge } from '@lidofinance/lido-app-ui';

import { useDappStatus } from 'modules/web3';
import { FormatPercent } from 'shared/formatters';
import { useLidoApr } from 'shared/hooks';
import { Loader } from 'shared/components/loader';
import { toMotionState } from 'shared/motion';
import { useDelayedShow } from 'shared/hooks';

import { WithdrawalClaim } from '../withdrawal';
import { StakedPosition } from './staked-position';
import { BorderedCard, UnconnectedText } from './styles';

// "X.X% APR" in the bold body text
const APR_PLACEHOLDER_WIDTH = 72;

const UnconnectedPosition = () => {
  const { isWalletResolving } = useDappStatus();
  const { data, isLoading } = useLidoApr();
  // no APR skeleton flash while the wallet resolves
  const shouldShow = useDelayedShow([isLoading]) && !isWalletResolving;

  const apr = data?.data?.smaApr;

  return (
    <BorderedCard>
      <UnconnectedText
        data-state={toMotionState(shouldShow)}
        data-testid="unconnectedText"
      >
        Stake with{' '}
        {/* the APR's width from the first render: the line wraps the same before and after it loads */}
        {(isLoading || apr) && (
          <Loader isLoading={isLoading} width={APR_PLACEHOLDER_WIDTH}>
            <span data-testid="lidoAprHeader">
              <FormatPercent decimals="percent" value={apr} /> APR
            </span>
          </Loader>
        )}
        <BodyLarge as="span" color="tertiary">
          daily rewards, stay liquid
        </BodyLarge>
      </UnconnectedText>
    </BorderedCard>
  );
};

const ConnectedPosition = () => (
  <BorderedCard>
    <StakedPosition />
    <WithdrawalClaim />
  </BorderedCard>
);

export const Position = () => {
  const { isWalletConnected } = useDappStatus();

  if (!isWalletConnected) {
    return <UnconnectedPosition />;
  }

  return <ConnectedPosition />;
};
