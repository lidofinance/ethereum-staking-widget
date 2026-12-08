import { useWatch } from 'react-hook-form';
import { DataListRow, Stack, Body, TextLink } from '@lidofinance/lido-app-ui';

import { TOKENS } from 'consts/tokens';
import { FormatToken } from 'shared/formatters';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import {
  AmountCard,
  Loader,
  TokenChainIcon,
  TokenSelectField,
  tokenSymbol,
} from '../../utils';
import { useFaqParam } from '../../routing';

import { WITHDRAW_FAQ_ID } from '../faq';

import { useWaitingTime } from './use-waiting-time';
import {
  useWithdrawalRouteState,
  useWithdrawalFormContext,
} from './withdrawal-form-context';

const ETH_SYMBOL = tokenSymbol(TOKENS.eth);

/** the receive row's tooltip: the amount can differ, how long the queue is */
const ReceiveInfo = () => {
  const { publicInfo } = useWithdrawalRouteState();
  const { text: queueWaitingTime } = useWaitingTime(null);
  const { open } = useFaqParam();

  return (
    <Stack gap={8}>
      <span>
        The final amount of claimable ETH can differ
        <br />
        For more info, please read{' '}
        <TextLink
          size="inherit"
          onClick={() => {
            trackMatomoEvent(
              MATOMO_CLICK_EVENTS_TYPES.withdrawalFAQtooltipEthAmount,
            );
            open(WITHDRAW_FAQ_ID.claimableAmountDifference);
          }}
        >
          FAQ
        </TextLink>
      </span>
      <span>
        The withdrawal request time depends on the mode, overall amount of stETH
        in queue and other factors.
      </span>
      <span>
        Amount:{' '}
        <FormatToken
          amount={publicInfo?.queueAmount}
          symbol="stETH"
          showAmountTip={false}
        />
        <br />
        Waiting time: {queueWaitingTime}
      </span>
    </Stack>
  );
};

/** the amount to withdraw, and the ETH it is for, once the wait is over */
export const WithdrawalInput = () => {
  const { control } = useWithdrawalFormContext();
  const [tokenIn, amount] = useWatch({ control, name: ['tokenIn', 'amount'] });
  const { maxAmount, isContextLoading, amountInUsd, amountInEth, quote } =
    useWithdrawalRouteState();
  // the queue counts in stETH: wstETH by its value
  const { text: waitingTime, isLoading: isWaitingTimeLoading } =
    useWaitingTime(amountInEth);

  return (
    <AmountCard
      control={control}
      name="amount"
      label="Withdrawal amount"
      symbol={tokenSymbol(tokenIn.token)}
      maxAmount={maxAmount}
      maxEvent={MATOMO_CLICK_EVENTS_TYPES.withdrawalMaxInput}
      isMaxLoading={isContextLoading}
      amountInUsd={amountInUsd}
      inputTestId="requestInput"
      tokenSelector={
        <TokenSelectField
          control={control}
          name="tokenIn"
          // stETH and wstETH on every supported L1, testnets included
          tokenList="withdrawable"
          switchChainOnPick
        />
      }
    >
      <DataListRow
        label={
          <>
            Receive in{' '}
            <Loader isLoading={isWaitingTimeLoading} variant="text" width={52}>
              <span data-testid="waitingTime">{waitingTime}</span>
            </Loader>
          </>
        }
        info={<ReceiveInfo />}
        dataTestId={{ root: 'lidoOptionSection', value: 'lidoOptionAmount' }}
        value={
          <Stack direction="row" gap={6} align="center">
            <TokenChainIcon
              token={ETH_SYMBOL}
              chainId={tokenIn.chainId}
              size={24}
            />
            <Body as="span" weight="semibold">
              <FormatToken
                amount={amount ? quote?.amountOut : undefined}
                symbol={ETH_SYMBOL}
                fallback={ETH_SYMBOL}
              />
            </Body>
          </Stack>
        }
      />
    </AmountCard>
  );
};
