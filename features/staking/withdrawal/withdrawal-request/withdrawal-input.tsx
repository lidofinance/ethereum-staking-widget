import { useWatch } from 'react-hook-form';
import { DataListRow, Stack, Body } from '@lidofinance/lido-app-ui';

import { TOKENS } from 'consts/tokens';

import {
  AmountCard,
  Loader,
  TokenChainIcon,
  TokenSelectField,
  formatTokenAmount,
  tokenSymbol,
} from '../../utils';

import { useWaitingTime } from './use-waiting-time';
import {
  useWithdrawalRouteState,
  useWithdrawalFormContext,
} from './withdrawal-form-context';

const ETH_SYMBOL = tokenSymbol(TOKENS.eth);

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
      isMaxLoading={isContextLoading}
      amountInUsd={amountInUsd}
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
              {waitingTime}
            </Loader>
          </>
        }
        info="The final amount of claimable ETH can differ"
        value={
          <Stack direction="row" gap={6} align="center">
            <TokenChainIcon
              token={ETH_SYMBOL}
              chainId={tokenIn.chainId}
              size={24}
            />
            <Body as="span" weight="semibold">
              {formatTokenAmount(
                ETH_SYMBOL,
                amount ? quote?.amountOut : undefined,
              )}
            </Body>
          </Stack>
        }
      />
    </AmountCard>
  );
};
