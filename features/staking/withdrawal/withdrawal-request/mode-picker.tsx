import { useController } from 'react-hook-form';
import { SegmentedControlCard, Tag } from '@lidofinance/lido-app-ui';

import { PARTNER_FEE_PCT } from 'modules/dexes/cowswap';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { Loader, isOneOf } from '../../utils';

import {
  formatRate,
  useCowswapStethRate,
  useWithdrawalDex,
} from '../withdrawal-dex';

import { useWaitingTime } from './use-waiting-time';
import {
  WITHDRAWAL_MODES,
  WITHDRAWAL_MODE_PICK_EVENTS,
  useWithdrawalFormContext,
} from './withdrawal-form-context';

const isWithdrawalMode = isOneOf(WITHDRAWAL_MODES);

const DexRate = () => {
  const { data: rate, isLoading, isError } = useCowswapStethRate();
  // a failed refetch keeps the old rate, which must not show as current
  const text =
    rate === undefined || isError ? 'market rate' : `~${formatRate(rate)} ETH`;
  return (
    <>
      1 stETH ={' '}
      <Loader isLoading={isLoading} variant="text" width={64}>
        {text}
      </Loader>
    </>
  );
};

/** the Lido queue or a DEX swap; the DEX only where it is on offer */
export const ModePicker = () => {
  const { isAvailable: isDexAvailable } = useWithdrawalDex();
  const { control } = useWithdrawalFormContext();
  const { field } = useController({ control, name: 'mode' });
  const { text: waitingTime, isLoading: isWaitingTimeLoading } =
    useWaitingTime(null);

  if (!isDexAvailable) return null;

  return (
    <SegmentedControlCard
      aria-label="Withdrawal method"
      value={field.value}
      onChange={(value) => {
        if (!isWithdrawalMode(value)) return;
        field.onChange(value);
        trackMatomoEvent(WITHDRAWAL_MODE_PICK_EVENTS[value]);
      }}
      items={[
        {
          value: 'dex',
          title: 'Instant Swap',
          tag: `Fee ${PARTNER_FEE_PCT}%`,
          description: (
            <>
              <DexRate />
              <br />
              Waiting time ~30 seconds
            </>
          ),
        },
        {
          value: 'lido',
          title: 'Standard',
          tag: <Tag variant="success">Free</Tag>,
          description: (
            <>
              1 stETH = 1 ETH
              <br />
              Waiting time{' '}
              <Loader
                isLoading={isWaitingTimeLoading}
                variant="text"
                width={52}
              >
                {waitingTime}
              </Loader>
            </>
          ),
        },
      ]}
    />
  );
};
