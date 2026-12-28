import { SegmentedControlCard, Tag } from '@lidofinance/lido-app-ui';
import { useController } from 'react-hook-form';

import { PARTNER_FEE_PCT } from 'modules/dexes/cowswap';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { Loader } from 'shared/components/loader';
import { isOneOf } from 'utils/is-one-of';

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
      <span data-testid="dexRate">
        1 stETH ={' '}
        <Loader isLoading={isLoading} variant="text" width={64}>
          {text}
        </Loader>
      </span>
    </>
  );
};

/** the Lido queue or a DEX swap; the DEX unless switched off remotely */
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
              <span data-testid="dexWaitingTime">Waiting time ~30 seconds</span>
            </>
          ),
          dataTestId: { root: 'dexOptions', title: 'dexTitle', tag: 'dexFee' },
        },
        {
          value: 'lido',
          title: 'Standard',
          tag: (
            <Tag variant="success" dataTestId={{ root: 'lidoOptionFee' }}>
              Free
            </Tag>
          ),
          description: (
            <>
              <span data-testid="lidoOptionRate">1 stETH = 1 ETH</span>
              <br />
              <span data-testid="lidoOptionWaitingTime">
                Waiting time{' '}
                <Loader
                  isLoading={isWaitingTimeLoading}
                  variant="text"
                  width={52}
                >
                  {waitingTime}
                </Loader>
              </span>
            </>
          ),
          dataTestId: { root: 'lidoOption', title: 'lidoOptionTitle' },
        },
      ]}
    />
  );
};
