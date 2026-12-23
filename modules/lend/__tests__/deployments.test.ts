import { encodeAbiParameters, isAddress, keccak256 } from 'viem';
import { hoodi, mainnet, sepolia } from 'viem/chains';

import { MARKET_PARAMS } from '../abi/market-structs';
import {
  LEND_DEPLOYMENTS,
  resolveLendDeployment,
  resolveLendIndexerUrl,
  type LendDeployment,
} from '../deployments';

const deployments = Object.entries<LendDeployment>(LEND_DEPLOYMENTS);

describe('resolveLendIndexerUrl', () => {
  const { mainnet: mainnetDeployment } = LEND_DEPLOYMENTS;

  it('is the host of the deployment without an override', () => {
    expect(resolveLendIndexerUrl(mainnetDeployment, undefined)).toBe(
      mainnetDeployment.indexerUrl,
    );
    expect(resolveLendIndexerUrl(mainnetDeployment, '')).toBe(
      mainnetDeployment.indexerUrl,
    );
  });

  it('is the override without its trailing slash', () => {
    expect(
      resolveLendIndexerUrl(mainnetDeployment, 'https://indexer.test/'),
    ).toBe('https://indexer.test');
  });

  it('is undefined without a deployment and an override', () => {
    expect(resolveLendIndexerUrl(undefined, undefined)).toBeUndefined();
  });
});

describe.each(deployments)('Lend deployment %s', (_key, deployment) => {
  it('has an HTTPS indexer host without a trailing slash', () => {
    expect(deployment.indexerUrl).toMatch(/^https:\/\/[a-z0-9.-]+$/u);
  });

  it('has a unique slug and market ID for every market', () => {
    const slugs = deployment.markets.map(({ id }) => id);
    const marketIds = deployment.markets.map(({ marketId }) => marketId);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(marketIds).size).toBe(marketIds.length);
  });

  it.each(deployment.markets)(
    'derives the market ID of $id from its parameters',
    ({ marketId, loanToken, collateralToken, oracle, irm, lltv }) => {
      const encodedParams = encodeAbiParameters(
        [MARKET_PARAMS],
        [{ loanToken, collateralToken, oracle, irm, lltv }],
      );
      expect(keccak256(encodedParams)).toBe(marketId);
    },
  );

  it('holds checksummed addresses only', () => {
    const { core, bundler, previousAdapters = [], markets } = deployment;
    const addresses = [
      core,
      ...(bundler
        ? [
            bundler.bundler3,
            bundler.generalAdapter,
            bundler.vaultAdapter,
            bundler.weth,
            bundler.stEth,
            bundler.wstEth,
          ]
        : []),
      ...previousAdapters,
      ...markets.flatMap((market) => [
        market.loanToken,
        market.collateralToken,
        market.oracle,
        market.irm,
        market.controller,
        market.guardianSignals,
        market.vault,
      ]),
    ];
    expect(addresses.filter((address) => !isAddress(address))).toEqual([]);
  });

  it('binds the adapter tokens of the ETH market', () => {
    const ethMarket = deployment.markets.find(({ id }) => id === 'eth');
    expect(ethMarket?.loanToken).toBe(deployment.bundler?.weth);
    expect(ethMarket?.collateralToken).toBe(deployment.bundler?.wstEth);
  });
});

describe('resolveLendDeployment', () => {
  it('uses the chain default without a key', () => {
    expect(resolveLendDeployment(mainnet.id, undefined)).toBe(
      LEND_DEPLOYMENTS.mainnet,
    );
    expect(resolveLendDeployment(hoodi.id, undefined)).toBe(
      LEND_DEPLOYMENTS['hoodi-testnet'],
    );
  });

  it('uses the named deployment of the chain', () => {
    expect(resolveLendDeployment(hoodi.id, 'hoodi-pilot-2')).toBe(
      LEND_DEPLOYMENTS['hoodi-pilot-2'],
    );
  });

  it.each(['hoodi-pilot-2', 'unknown', 'constructor', ''])(
    'ignores the key "%s" on another chain or without a deployment',
    (key) => {
      expect(resolveLendDeployment(mainnet.id, key)).toBe(
        LEND_DEPLOYMENTS.mainnet,
      );
    },
  );

  it('has no deployment on a chain without Lend', () => {
    expect(resolveLendDeployment(sepolia.id, undefined)).toBeUndefined();
    expect(resolveLendDeployment(sepolia.id, 'mainnet')).toBeUndefined();
  });
});
