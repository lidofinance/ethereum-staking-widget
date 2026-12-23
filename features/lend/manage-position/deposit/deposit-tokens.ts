import { isAddressEqual } from 'viem';

import { TOKEN_SYMBOLS, type TokenSymbol } from 'consts/tokens';

import type { LendBundler, LendMarket } from 'modules/lend';

/** the tokens a lender can pay with */
export type LendDepositToken = Extract<TokenSymbol, 'ETH' | 'WETH' | 'USDC'>;

const LOAN_TOKEN_BY_SYMBOL: Record<string, LendDepositToken> = {
  // the market holds wrapped ETH
  ETH: TOKEN_SYMBOLS.weth,
  USDC: TOKEN_SYMBOLS.usdc,
};

/** true when the bundler can wrap native ETH for this market */
export const canDepositNative = (
  market: Pick<LendMarket, 'loanToken'>,
  bundler: Pick<LendBundler, 'weth'> | undefined,
) => !!bundler && isAddressEqual(market.loanToken, bundler.weth);

/**
 * What the deposit form offers, the default first: native ETH when the
 * bundler wraps it, then the loan token itself.
 */
export const getLendDepositTokens = (
  market: Pick<LendMarket, 'loanToken' | 'loanSymbol'>,
  bundler: Pick<LendBundler, 'weth'> | undefined,
): LendDepositToken[] => {
  const loanToken = LOAN_TOKEN_BY_SYMBOL[market.loanSymbol];
  if (!loanToken) return [];
  return canDepositNative(market, bundler)
    ? [TOKEN_SYMBOLS.eth, loanToken]
    : [loanToken];
};
