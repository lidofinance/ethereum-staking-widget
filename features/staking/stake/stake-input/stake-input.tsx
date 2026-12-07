import { useCallback } from 'react';
import { DataListRow } from '@lidofinance/lido-app-ui';
import { useWatch } from 'react-hook-form';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';

import {
  AmountCard,
  TokenSelectField,
  tokenSymbol,
  type TokenOnChain,
} from '../../utils';
import {
  isTokenInRoutable,
  useStakeRouteState,
  useStakeFormContext,
  useStakingTokenOutList,
} from '../stake-form-context';
import { SwapBanner } from '../../banners';
import { TokenOutSelect } from '../token-out-select';

export const StakeInput = () => {
  const { control } = useStakeFormContext();
  // the route decides the max (balance, stake limit, pool capacity)
  const { maxAmount, isContextLoading, amountInUsd } = useStakeRouteState();
  const tokenIn = useWatch({ control, name: 'tokenIn' });
  const tokenOut = useWatch({ control, name: 'tokenOut' });
  // only tokens some route takes: the page spans wrap-only L2s too
  const tokensOut = useStakingTokenOutList();
  const isRoutable = useCallback(
    (token: TokenOnChain) => isTokenInRoutable(token, tokensOut),
    [tokensOut],
  );

  return (
    <AmountCard
      control={control}
      name="amount"
      label="Stake amount"
      symbol={tokenSymbol(tokenIn.token)}
      maxAmount={maxAmount}
      isMaxLoading={isContextLoading}
      amountInUsd={amountInUsd}
      inputTestId="stakeInput"
      banner={<SwapBanner tokenOut={tokenOut} />}
      tokenSelector={
        <TokenSelectField
          control={control}
          name="tokenIn"
          tokenList="stakable"
          filter={isRoutable}
          switchChainOnPick
          pickEvent={MATOMO_CLICK_EVENTS_TYPES.stakeTokenSelect}
        />
      }
    >
      <DataListRow
        label="Receive"
        value={<TokenOutSelect />}
        dataTestId={{ root: 'youWillReceive' }}
      />
    </AmountCard>
  );
};
