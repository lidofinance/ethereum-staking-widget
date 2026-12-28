import { TOKENS } from 'consts/tokens';

import {
  formatOpportunityRate,
  getTokenOpportunities,
  isOpportunityMarketAvailable,
} from '../opportunities';

const LEND_ETH_PATH = '/lend/markets/eth';

const summary = (token?: Parameters<typeof getTokenOpportunities>[0]) =>
  getTokenOpportunities(token).map(
    ({ title, ctaLabel, href, description }) => ({
      title,
      ctaLabel,
      href,
      description,
    }),
  );

const titles = (token: Parameters<typeof getTokenOpportunities>[0]) =>
  getTokenOpportunities(token).map((opportunity) => opportunity.title);

describe('getTokenOpportunities', () => {
  it('returns nothing without a token', () => {
    expect(getTokenOpportunities(undefined)).toEqual([]);
    expect(getTokenOpportunities()).toEqual([]);
  });

  it.each([TOKENS.earneth, TOKENS.earnusd, TOKENS.unsteth])(
    'returns nothing for %s',
    (token) => {
      expect(getTokenOpportunities(token)).toEqual([]);
    },
  );

  it.each([
    [TOKENS.steth, 'stETH'],
    [TOKENS.wsteth, 'wstETH'],
  ])('offers EarnETH and Lido Lend borrow for %s', (token, symbol) => {
    expect(summary(token)).toEqual([
      {
        title: 'EarnETH',
        ctaLabel: 'Deposit',
        href: '/earn/eth/deposit',
        description: `DeFi yield on your ${symbol}`,
      },
      {
        title: 'Lido Lend',
        ctaLabel: 'Borrow',
        href: LEND_ETH_PATH,
        description: `Borrow ETH against ${symbol}`,
      },
    ]);
  });

  it.each([
    [TOKENS.eth, 'ETH'],
    [TOKENS.weth, 'WETH'],
  ])('offers EarnETH, staking and Lido Lend for %s', (token, symbol) => {
    expect(summary(token)).toEqual([
      {
        title: 'EarnETH',
        ctaLabel: 'Deposit',
        href: '/earn/eth/deposit',
        description: `DeFi yield on your ${symbol}`,
      },
      {
        title: 'Liquid Staking',
        ctaLabel: 'Stake',
        href: '/',
        description: `Receive stETH while staking ${symbol}`,
      },
      {
        title: 'Lido Lend',
        ctaLabel: 'Lend',
        href: LEND_ETH_PATH,
        description: `Lend ${symbol} with fallback exit`,
      },
    ]);
  });

  it.each([TOKENS.usdt, TOKENS.usde])('offers only EarnUSD for %s', (token) => {
    expect(summary(token)).toEqual([
      {
        title: 'EarnUSD',
        ctaLabel: 'Deposit',
        href: '/earn/usd/deposit',
        description: 'DeFi yield on your stablecoins',
      },
    ]);
  });

  it('offers lend markets, EarnUSD and Savings for usdc', () => {
    const opportunities = getTokenOpportunities(TOKENS.usdc);

    expect(titles(TOKENS.usdc)).toEqual([
      'Lido Lend: USDC/JAAA',
      'Lido Lend: USDC/JTRSY',
      'EarnUSD',
      'Lido Savings',
    ]);
    expect(opportunities.map((opportunity) => opportunity.href)).toEqual([
      '/lend/markets/usdc-dejaaa',
      '/lend/markets/usdc-dejtrsy',
      '/earn/usd/deposit',
      '/savings',
    ]);
  });

  it('gives Lend and Savings no rate source', () => {
    const lendAndSavingsOpportunities = [
      TOKENS.steth,
      TOKENS.eth,
      TOKENS.usdc,
    ].flatMap((token) =>
      getTokenOpportunities(token).filter(
        ({ title }) =>
          title.startsWith('Lido Lend') || title === 'Lido Savings',
      ),
    );

    expect(lendAndSavingsOpportunities.length).toBeGreaterThan(0);
    lendAndSavingsOpportunities.forEach((opportunity) => {
      expect(opportunity.rateSource).toBeUndefined();
    });
  });
});

describe('isOpportunityMarketAvailable', () => {
  const [lendJaaa, , earnUsd] = getTokenOpportunities(TOKENS.usdc);

  it('hides a Lend market the deployment lacks', () => {
    expect(isOpportunityMarketAvailable(lendJaaa, ['eth'])).toBe(false);
    expect(isOpportunityMarketAvailable(lendJaaa, [])).toBe(false);
  });

  it('keeps a Lend market of the deployment and every other product', () => {
    expect(isOpportunityMarketAvailable(lendJaaa, ['eth', 'usdc-dejaaa'])).toBe(
      true,
    );
    expect(isOpportunityMarketAvailable(earnUsd, [])).toBe(true);
  });
});

describe('formatOpportunityRate', () => {
  const [earnEth] = getTokenOpportunities(TOKENS.steth);
  const [, staking] = getTokenOpportunities(TOKENS.eth);
  const [earnUsd] = getTokenOpportunities(TOKENS.usdt);
  const [lend] = getTokenOpportunities(TOKENS.usdc);
  const savings = getTokenOpportunities(TOKENS.usdc)[3];

  it('formats the EarnETH rate', () => {
    expect(formatOpportunityRate(earnEth, { earnEth: 3.1 })).toBe('3.1% APY');
  });

  it('formats the staking rate', () => {
    expect(formatOpportunityRate(staking, { staking: 2.4 })).toBe('2.4% APR');
  });

  it('formats the EarnUSD rate', () => {
    expect(formatOpportunityRate(earnUsd, { earnUsd: 5.6 })).toBe('5.6% APY');
  });

  it('drops the trailing zero of a whole rate', () => {
    expect(formatOpportunityRate(earnEth, { earnEth: 3 })).toBe('3% APY');
  });

  it('uses only the rate of its own source', () => {
    expect(formatOpportunityRate(earnEth, { staking: 2.4 })).toBeNull();
  });

  it('returns null when the rate is missing', () => {
    expect(formatOpportunityRate(earnEth, {})).toBeNull();
    expect(formatOpportunityRate(earnEth, { earnEth: undefined })).toBeNull();
  });

  it.each([NaN, Infinity, -Infinity])('returns null for rate %s', (rate) => {
    expect(formatOpportunityRate(earnEth, { earnEth: rate })).toBeNull();
  });

  it('returns null for Lend and Savings even when rates are given', () => {
    const rates = { staking: 2.4, earnEth: 3.1, earnUsd: 5.6 };

    expect(formatOpportunityRate(lend, rates)).toBeNull();
    expect(formatOpportunityRate(savings, rates)).toBeNull();
  });
});
