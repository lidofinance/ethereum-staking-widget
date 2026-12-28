import {
  useLendMarket,
  useLendMarketReadArgs,
  useLendPosition,
} from 'modules/lend';
import { useDappStatus } from 'modules/web3';

import { useShownWithdrawRange } from './use-shown-withdraw-range';
import { getWithdrawPreview } from './withdraw-preview';

import type { LendMarketId } from '../../routing/pages';

type UseWithdrawPreviewArgs = {
  marketId: LendMarketId;
  amount: bigint | null;
  token: string;
};

/** the preview of the form with the position figures it is made from */
export const useWithdrawPreview = ({
  marketId,
  amount,
  token,
}: UseWithdrawPreviewArgs) => {
  const readArgs = useLendMarketReadArgs(marketId);
  const { isWalletConnected } = useDappStatus();
  const { data: snapshot } = useLendMarket(marketId);
  const { data: position } = useLendPosition(marketId);
  const shown = useShownWithdrawRange(marketId, token);

  // No collateral and no debt without a wallet. With one, no figure until
  // the position is read.
  const collateral = isWalletConnected ? position?.collateral : 0n;
  const debt = isWalletConnected ? position?.debtAssets : 0n;
  const preview = readArgs
    ? getWithdrawPreview({
        amount,
        isStEth: shown.isStEth,
        stEthRate: shown.stEthRate,
        collateral,
        debt,
        buckets: position?.buckets,
        limit: shown.limit,
        price: snapshot?.price,
        market: readArgs.market,
        minActivation: snapshot?.activation.minActivationAmount,
      })
    : undefined;

  return {
    preview,
    collateral,
    debt,
    price: snapshot?.price,
    range: shown.range,
    isRangeLoading: shown.isLoading,
  };
};
