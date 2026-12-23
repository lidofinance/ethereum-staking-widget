import { useMemo } from 'react';

import { useLendMarketReadArgs } from 'modules/lend';

import { getLendDepositTokens } from './deposit-tokens';

import type { LendMarketId } from '../../routing/pages';

/** what the deposit form of the market offers; empty without a deployment */
export const useLendDepositTokens = (marketId: LendMarketId) => {
  const readArgs = useLendMarketReadArgs(marketId);
  return useMemo(
    () =>
      readArgs
        ? getLendDepositTokens(readArgs.market, readArgs.deployment.bundler)
        : [],
    [readArgs],
  );
};
