import {
  useLendMarket,
  useLendMarketReadArgs,
  useLendPosition,
} from 'modules/lend';
import { useDappStatus } from 'modules/web3';

import { getBorrowPreview } from './borrow-preview';

import type { LendMarketId } from '../routing/pages';

/** the preview of the borrow form with the position figures it is made from */
export const useShownBorrow = (
  marketId: LendMarketId,
  amount: bigint | null,
) => {
  const readArgs = useLendMarketReadArgs(marketId);
  const { isWalletConnected } = useDappStatus();
  const { data: snapshot } = useLendMarket(marketId);
  const { data: position, isLoading } = useLendPosition(marketId);

  // No debt and no collateral without a wallet. With one, no figure until
  // the position is read.
  const debt = isWalletConnected ? position?.debtAssets : 0n;
  const activeCollateral = isWalletConnected ? position?.buckets?.active : 0n;
  const activeValue = isWalletConnected ? position?.activeValue : 0n;
  const preview = getBorrowPreview({
    amount,
    debt,
    room: position?.borrowRoom,
    activeValue,
    activeCollateral,
    liquidity: snapshot?.availableLiquidity,
    minActivation: snapshot?.activation.minActivationAmount,
    lltv: readArgs?.market.lltv ?? 0n,
  });

  return { preview, debt, activeCollateral, activeValue, isLoading };
};
