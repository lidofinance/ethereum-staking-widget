import { useWatch } from 'react-hook-form';
import { Tooltip } from '@lidofinance/lido-ui';

import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { PARTNER_FEE_PCT } from 'modules/dexes/cowswap/consts';

import { useCowswapStethRate } from 'features/dex-withdrawals/cowswap/hooks/use-cowswap-steth-rate';
import { useWaitingTime } from 'features/withdrawals/hooks/useWaitingTime';
import { RequestFormInputType } from 'features/withdrawals/request/request-form-context';

import { trackMatomoEvent } from 'utils/track-matomo-event';

import { formatRate } from './format-rate';
import {
  InlineLoaderSmall,
  InlineQuestion,
  OptionsPickerBadge,
  OptionsPickerButton,
  OptionsPickerContainer,
  OptionsPickerDetail,
  OptionsPickerDetails,
  OptionsPickerHeader,
  OptionsPickerTitle,
} from './styles';

type OptionButtonProps = {
  onClick: React.ComponentProps<'button'>['onClick'];
  isActive?: boolean;
};

const DexButton = ({ isActive, onClick }: OptionButtonProps) => {
  const {
    data: rate,
    isLoading: isRateLoading,
    isError: isRateError,
  } = useCowswapStethRate();
  // a failed refetch keeps the old data, which must not be shown as current
  const currentRate = isRateError ? undefined : rate;

  return (
    <OptionsPickerButton
      data-testid="dexOptions"
      type="button"
      $active={isActive}
      onClick={onClick}
    >
      <OptionsPickerHeader>
        <OptionsPickerTitle data-testid="dexTitle">
          Instant Swap
        </OptionsPickerTitle>
        <OptionsPickerBadge $variant="neutral" data-testid="dexFee">
          Fee {PARTNER_FEE_PCT}%
        </OptionsPickerBadge>
      </OptionsPickerHeader>
      <OptionsPickerDetails>
        <OptionsPickerDetail data-testid="dexRate">
          <span>1 stETH =</span>{' '}
          {isRateLoading ? (
            <InlineLoaderSmall />
          ) : (
            <span>
              {currentRate !== undefined
                ? `~ ${formatRate(currentRate)} ETH`
                : 'market rate'}
            </span>
          )}
        </OptionsPickerDetail>
        <OptionsPickerDetail data-testid="dexWaitingTime">
          Waiting time ~ 30 seconds
        </OptionsPickerDetail>
      </OptionsPickerDetails>
    </OptionsPickerButton>
  );
};

const LidoButton = ({ isActive, onClick }: OptionButtonProps) => {
  const [amount] = useWatch<RequestFormInputType, ['amount']>({
    name: ['amount'],
  });
  const { isCongested } = useWaitingTime(null);
  const { value: waitingTime, isLoading: isWaitingTimeLoading } =
    useWaitingTime(amount, {
      isApproximate: true,
    });

  return (
    <OptionsPickerButton
      data-testid="lidoOption"
      type="button"
      $active={isActive}
      onClick={onClick}
    >
      <OptionsPickerHeader>
        <OptionsPickerTitle data-testid="lidoOptionTitle">
          Standard
        </OptionsPickerTitle>
        <OptionsPickerBadge data-testid="lidoOptionFee" $variant="success">
          Free
        </OptionsPickerBadge>
      </OptionsPickerHeader>
      <OptionsPickerDetails>
        <OptionsPickerDetail data-testid="lidoOptionRate">
          1 stETH = 1 ETH
        </OptionsPickerDetail>
        <OptionsPickerDetail data-testid="lidoOptionWaitingTime">
          <span>Waiting time</span>{' '}
          {isCongested && (
            <>
              <Tooltip title="Due to increased ecosystem activity, Ethereum’s validator exit queue is currently longer than usual. As a result, Lido withdrawals can take additional time to be processed.">
                <InlineQuestion />
              </Tooltip>{' '}
            </>
          )}
          {isWaitingTimeLoading ? (
            <InlineLoaderSmall />
          ) : (
            <span>{waitingTime}</span>
          )}
        </OptionsPickerDetail>
      </OptionsPickerDetails>
    </OptionsPickerButton>
  );
};

type OptionsPickerProps = {
  selectedOption: 'lido' | 'dex';
  onOptionSelect?: (value: 'lido' | 'dex') => void;
};

export const OptionsPicker = ({
  onOptionSelect,
  selectedOption,
}: OptionsPickerProps) => {
  return (
    <OptionsPickerContainer>
      <DexButton
        isActive={selectedOption === 'dex'}
        onClick={(e) => {
          e.preventDefault();
          trackMatomoEvent(MATOMO_CLICK_EVENTS_TYPES.withdrawalUseAggregators);
          onOptionSelect?.('dex');
        }}
      />
      <LidoButton
        isActive={selectedOption === 'lido'}
        onClick={(e) => {
          e.preventDefault();
          trackMatomoEvent(MATOMO_CLICK_EVENTS_TYPES.withdrawalUseLido);
          onOptionSelect?.('lido');
        }}
      />
    </OptionsPickerContainer>
  );
};
