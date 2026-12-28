import { config } from 'config';

import type { LendMarketId } from './routing/pages';

type LendMarketContent = {
  // the asset the lender supplies, as it is named in amounts
  loanSymbol: 'ETH' | 'USDC';
  // the token the market holds
  marketLoanSymbol: string;
  collateralSymbol: string;
  // the market is open only where the region check allows it
  requiresRegionCheck: boolean;
};

export const LEND_MARKET_CONTENT: Record<LendMarketId, LendMarketContent> = {
  eth: {
    loanSymbol: 'ETH',
    marketLoanSymbol: 'wETH',
    collateralSymbol: 'wstETH',
    requiresRegionCheck: false,
  },
  'usdc-dejaaa': {
    loanSymbol: 'USDC',
    marketLoanSymbol: 'USDC',
    collateralSymbol: 'deJAAA',
    requiresRegionCheck: true,
  },
  'usdc-dejtrsy': {
    loanSymbol: 'USDC',
    marketLoanSymbol: 'USDC',
    collateralSymbol: 'deJTRSY',
    requiresRegionCheck: true,
  },
};

export const LEND_TERMS_URL = `${config.rootOrigin}/lend/terms-of-use`;

/** the tracking plan has events for the ETH market only */
export const isLendMarketTracked = (marketId: LendMarketId) =>
  marketId === 'eth';

/** the reasons a form is closed while the market is held */
export const LEND_MARKET_PAUSED = 'Market paused';
export const LEND_MARKET_FROZEN = 'Market frozen';

/** shown when a form needs the position and cannot read it */
export const LEND_POSITION_UNAVAILABLE =
  'Could not read your position. Try again in a moment.';
