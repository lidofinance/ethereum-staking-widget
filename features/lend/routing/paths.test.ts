import { LEND_DEPLOYMENTS } from 'modules/lend/deployments';

import { getAvailableLendMarketIds, getLendPage, parseLendPath } from './index';
import { LEND_MARKET_IDS, lendPath } from './pages';

import type { LendDeployment } from 'modules/lend';

const state = vi.hoisted(() => ({
  deployment: undefined as LendDeployment | undefined,
}));

vi.mock('modules/lend', () => ({
  getActiveLendDeployment: () => state.deployment,
}));

describe('parseLendPath', () => {
  it.each(['catalog', ...LEND_MARKET_IDS] as const)(
    'recognises the path of %s',
    (page) => {
      expect(parseLendPath(lendPath(page) + '/?product=lend#details')).toBe(
        page,
      );
    },
  );

  it.each([
    '/',
    '/lending',
    '/lend/markets',
    '/lend//markets/eth',
    '/lend/markets/ETH',
    '/lend/markets/usdc-jaaa',
    '/lend/markets/eth/extra',
    '/lend/markets/%65th',
    '/lend/markets/__proto__',
    '/swap?next=/lend',
  ])('does not recognise %s', (path) => {
    expect(parseLendPath(path)).toBeUndefined();
  });
});

describe('getLendPage', () => {
  it('has only the catalog without a deployment', () => {
    state.deployment = undefined;
    expect(getAvailableLendMarketIds()).toEqual([]);
    expect(getLendPage('/lend')).toBe('catalog');
    expect(getLendPage('/lend/markets/eth')).toBeUndefined();
  });

  it('has the markets of the mainnet deployment', () => {
    state.deployment = LEND_DEPLOYMENTS.mainnet;
    expect(getAvailableLendMarketIds()).toEqual(['eth']);
    expect(getLendPage('/lend/markets/eth')).toBe('eth');
    expect(getLendPage('/lend/markets/usdc-dejaaa')).toBeUndefined();
  });

  it('has every market of a testnet deployment', () => {
    state.deployment = LEND_DEPLOYMENTS['hoodi-testnet'];
    expect(getAvailableLendMarketIds()).toEqual([...LEND_MARKET_IDS]);
    expect(getLendPage('/lend/markets/usdc-dejtrsy/')).toBe('usdc-dejtrsy');
  });

  it('has a page for every market of every deployment', () => {
    const deployedMarketIds = Object.values(LEND_DEPLOYMENTS).flatMap(
      ({ markets }) => markets.map(({ id }) => id),
    );
    expect(
      deployedMarketIds.filter(
        (id) => !(LEND_MARKET_IDS as readonly string[]).includes(id),
      ),
    ).toEqual([]);
  });
});
