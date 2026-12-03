import { useController } from 'react-hook-form';
import { SegmentedControlCard } from '@lidofinance/lido-app-ui';

import { trackMatomoEvent } from 'utils/track-matomo-event';

import { Loader, isOneOf } from '../../utils';

import { useWithdrawalDex } from '../withdrawal-dex';

import { useWaitingTime } from './use-waiting-time';
import {
  WITHDRAWAL_MODES,
  WITHDRAWAL_MODE_PICK_EVENTS,
  useWithdrawalFormContext,
} from './withdrawal-form-context';

const isWithdrawalMode = isOneOf(WITHDRAWAL_MODES);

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
          value: 'lido',
          title: 'Use Lido',
          description: (
            <>
              Est. wait:{' '}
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
        {
          value: 'dex',
          title: 'Swap on DEX',
          description: 'Timing varies by quote',
        },
      ]}
    />
  );
};
