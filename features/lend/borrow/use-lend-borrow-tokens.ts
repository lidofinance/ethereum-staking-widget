import { useMemo } from 'react';

import { useLendMarketReadArgs } from 'modules/lend';

import { getLendBorrowTokens } from './borrow-tokens';

import type { LendMarketId } from '../routing/pages';

/** what a loan of the market is given in; empty without a deployment */
export const useLendBorrowTokens = (marketId: LendMarketId) => {
  const readArgs = useLendMarketReadArgs(marketId);
  return useMemo(
    () =>
      readArgs
        ? getLendBorrowTokens(readArgs.market, readArgs.deployment.bundler)
        : [],
    [readArgs],
  );
};
