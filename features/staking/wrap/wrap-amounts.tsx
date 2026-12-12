import { formatEther } from 'viem';
import { IconArrowDown, RichInput, Stack } from '@lidofinance/lido-app-ui';
import { useWatch } from 'react-hook-form';

import { FormatPrice, FormatToken } from 'shared/formatters';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { AmountCard } from 'shared/components/amount-card';
import {
  TokenDropdown,
  TokenSelectField,
} from 'shared/components/token-selector';
import { getTokenSymbol } from 'utils/get-token-symbol';

import {
  useFlipWrapDirection,
  useWrapFormContext,
  useWrapRouteState,
} from './wrap-form-context';
import { getWrapTokenOut, isUnwrap, isWrapRoutable } from './wrap-routes';
import { FlipButton, FlipRow } from './styles';

import type { TokenOnChain } from 'utils/token-on-chain';

const isTokenRoutable = (tokenIn: TokenOnChain) => isWrapRoutable({ tokenIn });

export const WrapAmounts = () => {
  const { control } = useWrapFormContext();
  const [tokenIn, amount] = useWatch({ control, name: ['tokenIn', 'amount'] });
  const { maxAmount, isContextLoading, amountInUsd, quote, info } =
    useWrapRouteState();
  const flip = useFlipWrapDirection();

  const tokenOut = getWrapTokenOut(tokenIn);
  const symbolOut = getTokenSymbol(tokenOut.token);

  return (
    <Stack gap={4}>
      <AmountCard
        control={control}
        name="amount"
        label={isUnwrap(tokenIn) ? 'Unwrap amount' : 'Wrap amount'}
        symbol={getTokenSymbol(tokenIn.token)}
        maxAmount={maxAmount}
        isMaxLoading={isContextLoading}
        amountInUsd={amountInUsd}
        inputTestId={isUnwrap(tokenIn) ? 'unwrapInput' : 'wrapInput'}
        tokenSelector={
          <TokenSelectField
            control={control}
            name="tokenIn"
            // every token on L1, stETH and wstETH on the wrap L2s
            tokenList="wrappable"
            filter={isTokenRoutable}
            switchChainOnPick
            pickEvent={MATOMO_CLICK_EVENTS_TYPES.wrapTokenSelect}
          />
        }
      />
      <FlipRow>
        <FlipButton
          variant="surface"
          icon={<IconArrowDown />}
          aria-label={isUnwrap(tokenIn) ? 'Switch to wrap' : 'Switch to unwrap'}
          onClick={flip}
        />
      </FlipRow>
      <RichInput
        label="You will receive"
        dataTestId={{ root: 'youWillReceive' }}
        readOnly
        placeholder="0"
        value={amount && quote ? formatEther(quote.amountOut) : ''}
        tokenSelector={
          <TokenDropdown value={tokenOut} isStatic popoverLabel={symbolOut}>
            {() => null}
          </TokenDropdown>
        }
        // a conversion keeps the value: the same as what goes in
        secondaryValue={<FormatPrice amount={amountInUsd} />}
        balance={
          info && <FormatToken amount={info.balanceOut} symbol={symbolOut} />
        }
      />
    </Stack>
  );
};
