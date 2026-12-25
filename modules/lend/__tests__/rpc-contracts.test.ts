import invariant from 'tiny-invariant';
import { hoodi, mainnet, sepolia } from 'viem/chains';

import { LEND_DEPLOYMENTS } from '../deployments';
import {
  LEND_CONTRACT_ABIS,
  getLendContractNames,
  getLendEventContractNames,
} from '../rpc-contracts';

describe('getLendContractNames', () => {
  it('names every contract of the mainnet deployment', () => {
    const { core, bundler, markets } = LEND_DEPLOYMENTS.mainnet;
    const [market] = markets;
    invariant(bundler, 'mainnet has a bundler');
    invariant(market.rateModel.model === 'adaptive', 'an adaptive model');
    const adaptiveCurveConfig = market.rateModel.config;
    expect(getLendContractNames(mainnet.id, undefined)).toEqual({
      [core]: 'lendCore',
      [bundler.bundler3]: 'lendBundler',
      [bundler.generalAdapter]: 'lendGeneralAdapter',
      [bundler.vaultAdapter]: 'lendVaultAdapter',
      [bundler.weth]: 'lendToken',
      [bundler.stEth]: 'lendToken',
      [bundler.wstEth]: 'lendToken',
      [market.vault]: 'lendVault',
      [market.controller]: 'lendController',
      [market.guardianSignals]: 'lendGuardianSignals',
      [market.oracle]: 'lendOracle',
      [market.irm]: 'lendIrm',
      [market.rateModel.implementation]: 'lendAdaptiveCurveIrm',
      [adaptiveCurveConfig]: 'lendAdaptiveCurveConfig',
    });
  });

  it('covers the markets of the selected hoodi deployment only', () => {
    const names = getLendContractNames(hoodi.id, 'hoodi-pilot-2');
    for (const market of LEND_DEPLOYMENTS['hoodi-pilot-2'].markets) {
      expect(names[market.vault]).toBe('lendVault');
      expect(names[market.collateralToken]).toBe('lendToken');
    }
    for (const market of LEND_DEPLOYMENTS['hoodi-testnet'].markets) {
      expect(names[market.vault]).toBeUndefined();
    }
  });

  it('is empty on a chain without Lend', () => {
    expect(getLendContractNames(sepolia.id, 'mainnet')).toEqual({});
  });

  it('has an ABI for every name', () => {
    const names = Object.values(getLendContractNames(hoodi.id, undefined));
    expect(names.filter((name) => !LEND_CONTRACT_ABIS[name])).toEqual([]);
  });
});

describe('getLendEventContractNames', () => {
  it('names only the guardian contract of every market', () => {
    const { markets } = LEND_DEPLOYMENTS['hoodi-testnet'];
    const guardians = new Set(markets.map((market) => market.guardianSignals));

    const names = getLendEventContractNames(hoodi.id, 'hoodi-testnet');

    expect(new Set(Object.keys(names))).toEqual(guardians);
    expect(new Set(Object.values(names))).toEqual(
      new Set(['lendGuardianSignals']),
    );
  });

  it('is empty on a chain without Lend', () => {
    expect(getLendEventContractNames(sepolia.id, 'mainnet')).toEqual({});
  });
});
