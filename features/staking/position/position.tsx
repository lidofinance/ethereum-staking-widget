import { BodyLarge } from '@lidofinance/lido-app-ui';

import { useDappStatus } from 'modules/web3';
import { FormatPercent } from 'shared/formatters';
import { useLidoApr } from 'shared/hooks';

import { Loader, toMotionState, useDelayedShow } from '../utils';

import { STAKE_PATH, useIsStakePageDisabled } from '../routing';
import { WithdrawalClaim } from '../withdrawal';

import { StakedPosition } from './staked-position';
import { BorderedCard, UnconnectedText } from './styles';

const UnconnectedPosition = () => {
  const { isWalletResolving } = useDappStatus();
  const { data, isLoading } = useLidoApr();
  // no APR skeleton flash while the wallet resolves
  const shouldShow = useDelayedShow([isLoading]) && !isWalletResolving;

  const apr = data?.data?.smaApr;

  return (
    <BorderedCard>
      <UnconnectedText data-state={toMotionState(shouldShow)}>
        Stake with{' '}
        {apr && (
          <Loader isLoading={isLoading}>
            <FormatPercent decimals="percent" value={apr} /> APR
          </Loader>
        )}
        <BodyLarge as="span" color="tertiary">
          daily rewards, stay liquid
        </BodyLarge>
      </UnconnectedText>
    </BorderedCard>
  );
};

const ConnectedPosition = () => {
  // claims answer to the withdrawals kill switch on every page
  const isWithdrawDisabled = useIsStakePageDisabled(STAKE_PATH.withdraw);
  return (
    <BorderedCard>
      <StakedPosition />
      {!isWithdrawDisabled && <WithdrawalClaim />}
    </BorderedCard>
  );
};

export const Position = () => {
  const { isWalletConnected } = useDappStatus();

  if (!isWalletConnected) {
    return <UnconnectedPosition />;
  }

  return <ConnectedPosition />;
};
