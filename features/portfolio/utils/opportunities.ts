import { formatPercent } from 'shared/formatters';
import { TOKENS, TOKEN_SYMBOLS, type Token } from 'consts/tokens';
import { HOME_PATH, LEND_PATH, SAVINGS_PATH } from 'consts/urls';
import { ETH_DEPOSIT_PATH, USD_DEPOSIT_PATH } from 'features/earn/consts';

// products with a known live rate in this app
export type OpportunityRateSource = 'staking' | 'earnEth' | 'earnUsd';

// percent units, e.g. 2.4; no value: the rate is unknown
export type OpportunityRates = Partial<Record<OpportunityRateSource, number>>;

export type OpportunityIcon =
  'staking' | 'earnEth' | 'earnUsd' | 'lendEth' | 'lendUsd' | 'savings';

export type PortfolioOpportunity = {
  icon: OpportunityIcon;
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
  // no source: the card shows no rate
  rateSource?: OpportunityRateSource;
  rateLabel?: 'APR' | 'APY';
};

const LEND_MARKETS_PATH = `${LEND_PATH}/markets/`;
const LEND_ETH_PATH = `${LEND_MARKETS_PATH}eth`;
const LEND_USDC_JAAA_PATH = `${LEND_MARKETS_PATH}usdc-dejaaa`;
const LEND_USDC_JTRSY_PATH = `${LEND_MARKETS_PATH}usdc-dejtrsy`;

const STABLECOINS_DESCRIPTION = 'DeFi yield on your stablecoins';
const LEND_STABLECOINS_DESCRIPTION = 'Lend stablecoins with fallback exit';

const earnEthOpportunity = (symbol: string): PortfolioOpportunity => ({
  icon: 'earnEth',
  title: 'EarnETH',
  description: `DeFi yield on your ${symbol}`,
  ctaLabel: 'Deposit',
  href: ETH_DEPOSIT_PATH,
  rateSource: 'earnEth',
  // the vault pages call the same number APY
  rateLabel: 'APY',
});

const stakingOpportunity = (symbol: string): PortfolioOpportunity => ({
  icon: 'staking',
  title: 'Liquid Staking',
  description: `Receive stETH while staking ${symbol}`,
  ctaLabel: 'Stake',
  href: HOME_PATH,
  rateSource: 'staking',
  rateLabel: 'APR',
});

const borrowEthOpportunity = (symbol: string): PortfolioOpportunity => ({
  icon: 'lendEth',
  title: 'Lido Lend',
  description: `Borrow ETH against ${symbol}`,
  ctaLabel: 'Borrow',
  href: LEND_ETH_PATH,
});

const lendEthOpportunity = (symbol: string): PortfolioOpportunity => ({
  icon: 'lendEth',
  title: 'Lido Lend',
  description: `Lend ${symbol} with fallback exit`,
  ctaLabel: 'Lend',
  href: LEND_ETH_PATH,
});

const EARN_USD_OPPORTUNITY: PortfolioOpportunity = {
  icon: 'earnUsd',
  title: 'EarnUSD',
  description: STABLECOINS_DESCRIPTION,
  ctaLabel: 'Deposit',
  href: USD_DEPOSIT_PATH,
  rateSource: 'earnUsd',
  rateLabel: 'APY',
};

const lendUsdcOpportunity = (
  market: string,
  href: string,
): PortfolioOpportunity => ({
  icon: 'lendUsd',
  title: `Lido Lend: USDC/${market}`,
  description: LEND_STABLECOINS_DESCRIPTION,
  ctaLabel: 'Lend',
  href,
});

const SAVINGS_OPPORTUNITY: PortfolioOpportunity = {
  icon: 'savings',
  title: 'Lido Savings',
  description: 'Yield-coin with predictable APR',
  ctaLabel: 'Deposit',
  href: SAVINGS_PATH,
};

const TOKEN_OPPORTUNITIES: Partial<Record<Token, PortfolioOpportunity[]>> = {
  [TOKENS.steth]: [
    earnEthOpportunity(TOKEN_SYMBOLS.steth),
    borrowEthOpportunity(TOKEN_SYMBOLS.steth),
  ],
  [TOKENS.wsteth]: [
    earnEthOpportunity(TOKEN_SYMBOLS.wsteth),
    borrowEthOpportunity(TOKEN_SYMBOLS.wsteth),
  ],
  [TOKENS.eth]: [
    earnEthOpportunity(TOKEN_SYMBOLS.eth),
    stakingOpportunity(TOKEN_SYMBOLS.eth),
    lendEthOpportunity(TOKEN_SYMBOLS.eth),
  ],
  [TOKENS.weth]: [
    earnEthOpportunity(TOKEN_SYMBOLS.weth),
    stakingOpportunity(TOKEN_SYMBOLS.weth),
    lendEthOpportunity(TOKEN_SYMBOLS.weth),
  ],
  [TOKENS.usdt]: [EARN_USD_OPPORTUNITY],
  [TOKENS.usde]: [EARN_USD_OPPORTUNITY],
  [TOKENS.usdc]: [
    lendUsdcOpportunity('JAAA', LEND_USDC_JAAA_PATH),
    lendUsdcOpportunity('JTRSY', LEND_USDC_JTRSY_PATH),
    EARN_USD_OPPORTUNITY,
    SAVINGS_OPPORTUNITY,
  ],
};

// cards only for verified tokens: a fake token must not get a CTA
export const getTokenOpportunities = (token?: Token): PortfolioOpportunity[] =>
  (token && TOKEN_OPPORTUNITIES[token]) || [];

// "3.1% APY"; null while the rate is unknown
export const formatOpportunityRate = (
  opportunity: PortfolioOpportunity,
  rates: OpportunityRates,
): string | null => {
  const rate = opportunity.rateSource && rates[opportunity.rateSource];
  if (rate == null || !Number.isFinite(rate) || !opportunity.rateLabel)
    return null;
  return `${formatPercent(rate, 'percent')} ${opportunity.rateLabel}`;
};

/** false for a Lend market the active deployment lacks: its page is a 404 */
export const isOpportunityMarketAvailable = (
  { href }: PortfolioOpportunity,
  lendMarketIds: readonly string[],
) =>
  !href.startsWith(LEND_MARKETS_PATH) ||
  lendMarketIds.includes(href.slice(LEND_MARKETS_PATH.length));
