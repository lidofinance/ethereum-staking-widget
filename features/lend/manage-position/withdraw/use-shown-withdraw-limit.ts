import { useMemo } from 'react';

import { useLendMarket, useLendPosition, useLendWallet } from 'modules/lend';

import { getLendWithdrawLimit } from './withdraw-limit';

import type { LendMarketId } from '../../routing/pages';

/** what the vault pays the lender now, from the data the form shows */
export const useShownWithdrawLimit = (marketId: LendMarketId) => {
  const { data: snapshot } = useLendMarket(marketId);
  const { data: position, isLoading: isPositionLoading } =
    useLendPosition(marketId);
  const { data: wallet, isLoading: isWalletLoading } = useLendWallet(marketId);

  const supplyAssets = position?.supplyAssets;
  const supplyShares = position?.supplyShares;
  const maxWithdraw = wallet?.maxWithdraw;
  const maxRedeem = wallet?.maxRedeem;
  const hasBadDebt = snapshot?.hasBadDebt ?? false;
  const etherBalance = wallet?.balances.native;
  const isLoading = isPositionLoading || isWalletLoading;

  // by value: the snapshots are new objects on every poll
  return useMemo(() => {
    const limits = {
      supplyAssets,
      supplyShares,
      maxWithdraw,
      maxRedeem,
      hasBadDebt,
    };
    return {
      limits,
      ...getLendWithdrawLimit(limits),
      etherBalance,
      isLoading,
    };
  }, [
    supplyAssets,
    supplyShares,
    maxWithdraw,
    maxRedeem,
    hasBadDebt,
    etherBalance,
    isLoading,
  ]);
};
