import { LEND_DEPLOYMENTS } from 'modules/lend';

import { LEND_MARKET_CONTENT } from '../../consts';
import { LEND_MARKET_IDS } from '../../routing/pages';
import {
  getLendCollateralTokens,
  isStEthCollateralToken,
  listLendCollateralTokens,
} from '../collateral-tokens';

const WSTETH = '0x1111111111111111111111111111111111111111';
const OTHER = '0x2222222222222222222222222222222222222222';
const bundler = { wstEth: WSTETH, coreActions: true } as const;
const wstEthMarket = { collateralToken: WSTETH } as const;

describe('getLendCollateralTokens', () => {
  it('offers wstETH and stETH where the bundler converts stETH', () => {
    // whatever the market is named
    const tokens = getLendCollateralTokens({
      market: wstEthMarket,
      bundler,
      collateralSymbol: 'stETH',
    });

    expect(listLendCollateralTokens(tokens)).toEqual(['wstETH', 'stETH']);
    expect(isStEthCollateralToken('stETH', tokens)).toBe(true);
    expect(isStEthCollateralToken('wstETH', tokens)).toBe(false);
  });

  it('offers only the collateral token without a bundler for this core', () => {
    for (const noStEthBundler of [
      undefined,
      { ...bundler, coreActions: false },
    ]) {
      const tokens = getLendCollateralTokens({
        market: wstEthMarket,
        bundler: noStEthBundler,
        collateralSymbol: 'wstETH',
      });

      expect(listLendCollateralTokens(tokens)).toEqual(['wstETH']);
    }
  });

  it('has no stETH option for another collateral, even one named stETH', () => {
    const tokens = getLendCollateralTokens({
      market: { collateralToken: OTHER },
      bundler,
      collateralSymbol: 'stETH',
    });

    expect(listLendCollateralTokens(tokens)).toEqual(['stETH']);
    expect(isStEthCollateralToken('stETH', tokens)).toBe(false);
  });
});

describe('the collateral tokens of the real deployments', () => {
  const cases = Object.entries(LEND_DEPLOYMENTS).flatMap(([key, deployment]) =>
    deployment.markets.map(
      (market) => [key, market.id, deployment, market] as const,
    ),
  );

  it.each(cases)(
    '%s %s: distinct options, the default is not stETH',
    (_key, id, deployment, market) => {
      const marketId = LEND_MARKET_IDS.find((knownId) => knownId === id);
      if (!marketId) throw new Error(`no page content for the market ${id}`);
      const tokens = getLendCollateralTokens({
        market,
        bundler: deployment.bundler,
        collateralSymbol: LEND_MARKET_CONTENT[marketId].collateralSymbol,
      });
      const options = listLendCollateralTokens(tokens);

      expect(new Set(options).size).toBe(options.length);
      expect(isStEthCollateralToken(tokens.collateral, tokens)).toBe(false);
      expect(tokens.collateral).toBe(
        LEND_MARKET_CONTENT[marketId].collateralSymbol,
      );
    },
  );
});
