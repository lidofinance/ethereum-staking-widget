import { isAddressEqual } from 'viem';

import { TOKEN_SYMBOLS, type TokenSymbol } from 'consts/tokens';

import type { LendBundler, LendMarket } from 'modules/lend';

/** the tokens a lender pays with and is paid in */
export type LendLoanToken = Extract<TokenSymbol, 'ETH' | 'WETH' | 'USDC'>;

const LOAN_TOKEN_BY_SYMBOL: Record<string, LendLoanToken> = {
  // the market holds wrapped ETH
  ETH: TOKEN_SYMBOLS.weth,
  USDC: TOKEN_SYMBOLS.usdc,
};

/** true when the bundler wraps and unwraps native ETH for this market */
export const canUseNativeLoan = (
  market: Pick<LendMarket, 'loanToken'>,
  bundler: Pick<LendBundler, 'weth'> | undefined,
) => !!bundler && isAddressEqual(market.loanToken, bundler.weth);

/**
 * What the lender forms offer, the default first: native ETH when the
 * bundler wraps and unwraps it, then the loan token itself.
 */
export const getLendLoanTokens = (
  market: Pick<LendMarket, 'loanToken' | 'loanSymbol'>,
  bundler: Pick<LendBundler, 'weth'> | undefined,
): LendLoanToken[] => {
  const loanToken = LOAN_TOKEN_BY_SYMBOL[market.loanSymbol];
  if (!loanToken) return [];
  return canUseNativeLoan(market, bundler)
    ? [TOKEN_SYMBOLS.eth, loanToken]
    : [loanToken];
};
