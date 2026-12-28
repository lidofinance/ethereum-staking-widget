import { useLendCollateralWallet, useLendPosition } from 'modules/lend';

import { isStEthCollateralToken } from '../collateral-tokens';
import { useLendCollateralTokens } from '../use-lend-collateral-tokens';
import { getWithdrawTokenRange } from './withdraw-amounts';

import type { LendMarketId } from '../../routing/pages';

/** what the position lets out now in `token`, from the data the form shows */
export const useShownWithdrawRange = (
  marketId: LendMarketId,
  token: string,
) => {
  const tokens = useLendCollateralTokens(marketId);
  const { data: position, isLoading: isPositionLoading } =
    useLendPosition(marketId);
  const { data: wallet, isLoading: isWalletLoading } =
    useLendCollateralWallet(marketId);

  const isStEth = !!tokens && isStEthCollateralToken(token, tokens);
  const limit = position?.withdrawLimit;
  const stEthRate = wallet?.stEth?.rate;
  return {
    isStEth,
    limit,
    stEthRate,
    range: limit && getWithdrawTokenRange({ isStEth, stEthRate, limit }),
    isLoading: isPositionLoading || (isStEth && isWalletLoading),
  };
};
