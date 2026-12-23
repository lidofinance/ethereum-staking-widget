import { useMemo } from 'react';

import { useLendMarketReadArgs } from 'modules/lend';

import { LEND_MARKET_CONTENT } from '../consts';
import { getLendCollateralTokens } from './collateral-tokens';

import type { LendMarketId } from '../routing/pages';

/** what the collateral forms of the market offer; none without a deployment */
export const useLendCollateralTokens = (marketId: LendMarketId) => {
  const readArgs = useLendMarketReadArgs(marketId);
  const { collateralSymbol } = LEND_MARKET_CONTENT[marketId];
  return useMemo(
    () =>
      readArgs
        ? getLendCollateralTokens({
            market: readArgs.market,
            bundler: readArgs.deployment.bundler,
            collateralSymbol,
          })
        : undefined,
    [readArgs, collateralSymbol],
  );
};
