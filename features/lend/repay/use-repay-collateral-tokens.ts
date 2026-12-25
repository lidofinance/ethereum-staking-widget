import { useLendMarketReadArgs } from 'modules/lend';

import { useLendCollateralTokens } from '../manage-collateral/use-lend-collateral-tokens';

import type { LendMarketId } from '../routing/pages';

/**
 * The tokens the repay form gives collateral out in. Undefined where it has
 * no collateral field: collateral leaves with a repay only through the
 * bundler of the core.
 */
export const useRepayCollateralTokens = (marketId: LendMarketId) => {
  const readArgs = useLendMarketReadArgs(marketId);
  const tokens = useLendCollateralTokens(marketId);
  return readArgs?.deployment.bundler?.coreActions ? tokens : undefined;
};
