import { useMemo } from 'react';

import { useLendPosition, useLendWallet } from 'modules/lend';

import { getLendWithdrawLimit } from './withdraw-limit';

import type { LendMarketId } from '../../routing/pages';

/** what the vault pays the lender now, from the data the form shows */
export const useShownWithdrawLimit = (marketId: LendMarketId) => {
  const { data: position, isLoading: isPositionLoading } =
    useLendPosition(marketId);
  const { data: wallet } = useLendWallet(marketId);

  return useMemo(() => {
    const limits = {
      supplyAssets: position?.supplyAssets,
      supplyShares: position?.supplyShares,
      maxWithdraw: wallet?.maxWithdraw,
      maxRedeem: wallet?.maxRedeem,
    };
    return {
      limits,
      ...getLendWithdrawLimit(limits),
      etherBalance: wallet?.balances.native,
      isPositionLoading,
    };
  }, [position, wallet, isPositionLoading]);
};
