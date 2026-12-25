import { TOKEN_SYMBOLS } from 'consts/tokens';

import {
  getLendLoanTokens,
  type LendLoanToken,
} from '../manage-position/loan-tokens';

import type { LendBundler, LendMarket } from 'modules/lend';

/**
 * What a loan is given in, the default first: native ETH when the bundler
 * unwraps it and acts on this core, then the loan token itself.
 */
export const getLendBorrowTokens = (
  market: Pick<LendMarket, 'loanToken' | 'loanSymbol'>,
  bundler: Pick<LendBundler, 'weth' | 'coreActions'> | undefined,
): LendLoanToken[] => {
  const tokens = getLendLoanTokens(market, bundler);
  return bundler?.coreActions
    ? tokens
    : tokens.filter((token) => token !== TOKEN_SYMBOLS.eth);
};
