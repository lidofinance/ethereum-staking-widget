import { useCallback } from 'react';
import { DataListRow } from '@lidofinance/lido-app-ui';
import { useWatch } from 'react-hook-form';

import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { AmountCard } from 'shared/components/amount-card';
import { TokenSelectField } from 'shared/components/token-selector';
import { getTokenSymbol } from 'utils/get-token-symbol';

import { SwapBanner } from '../../banners';
import {
  isTokenInRoutable,
  useStakeRouteState,
  useStakeFormContext,
  useStakingTokenOutList,
} from '../stake-form-context';
import { TokenOutSelect } from '../token-out-select';

import type { TokenOnChain } from 'utils/token-on-chain';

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
      symbol={getTokenSymbol(tokenIn.token)}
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
