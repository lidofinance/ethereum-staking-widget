import { useMemo } from 'react';

import { useLendMarketReadArgs } from 'modules/lend';

import { getLendLoanTokens } from './loan-tokens';

import type { LendMarketId } from '../routing/pages';

/** what the lender forms of the market offer; empty without a deployment */
export const useLendLoanTokens = (marketId: LendMarketId) => {
  const readArgs = useLendMarketReadArgs(marketId);
  return useMemo(
    () =>
      readArgs
        ? getLendLoanTokens(readArgs.market, readArgs.deployment.bundler)
        : [],
    [readArgs],
  );
};
