import { erc20Abi, getAddress, type Address } from 'viem';

import {
  LEND_BUNDLER_ABI,
  LEND_CONTROLLER_ABI,
  LEND_CORE_ABI,
  LEND_GENERAL_ADAPTER_ABI,
  LEND_GUARDIAN_SIGNALS_ABI,
  LEND_IRM_ABI,
  LEND_IRM_ROUTER_ABI,
  LEND_ORACLE_ABI,
  LEND_ADAPTIVE_CURVE_CONFIG_ABI,
  LEND_ADAPTIVE_CURVE_IRM_ABI,
  LEND_LINEAR_KINK_IRM_ABI,
  LEND_VAULT_ABI,
  LEND_VAULT_ADAPTER_ABI,
  LEND_WSTETH_RATE_ABI,
} from './abi';
import { resolveLendDeployment } from './deployments';

// The api server decodes eth_call metrics with these ABIs.
export const LEND_CONTRACT_ABIS = {
  lendCore: LEND_CORE_ABI,
  lendVault: LEND_VAULT_ABI,
  lendController: LEND_CONTROLLER_ABI,
  lendGuardianSignals: LEND_GUARDIAN_SIGNALS_ABI,
  lendOracle: LEND_ORACLE_ABI,
  // the market `irm` is a router proxy in front of the rate model
  lendIrm: [...LEND_IRM_ABI, ...LEND_IRM_ROUTER_ABI],
  lendAdaptiveCurveIrm: LEND_ADAPTIVE_CURVE_IRM_ABI,
  lendAdaptiveCurveConfig: LEND_ADAPTIVE_CURVE_CONFIG_ABI,
  lendLinearKinkIrm: LEND_LINEAR_KINK_IRM_ABI,
  lendBundler: LEND_BUNDLER_ABI,
  lendGeneralAdapter: LEND_GENERAL_ADAPTER_ABI,
  lendVaultAdapter: LEND_VAULT_ADAPTER_ABI,
  // wstETH is a token with two rate getters the forms read
  lendToken: [...erc20Abi, ...LEND_WSTETH_RATE_ABI],
} as const;

export type LendContractName = keyof typeof LEND_CONTRACT_ABIS;

// the contracts whose event logs the app reads: the guardian reviews and bans
const LEND_CONTRACTS_WITH_EVENTS: readonly LendContractName[] = [
  'lendGuardianSignals',
];

/**
 * The contracts of the chain's Lend deployment the app calls through the RPC
 * proxy, by address. Markets share tokens and adapters: the first name stays.
 */
export const getLendContractNames = (
  chainId: number,
  deploymentKey: string | undefined,
): Record<Address, LendContractName> => {
  const names: Record<Address, LendContractName> = {};
  const deployment = resolveLendDeployment(chainId, deploymentKey);
  if (!deployment) return names;

  const register = (address: Address, name: LendContractName) => {
    names[getAddress(address)] ??= name;
  };

  register(deployment.core, 'lendCore');
  const { bundler } = deployment;
  if (bundler) {
    register(bundler.bundler3, 'lendBundler');
    register(bundler.generalAdapter, 'lendGeneralAdapter');
    register(bundler.vaultAdapter, 'lendVaultAdapter');
    register(bundler.weth, 'lendToken');
    register(bundler.stEth, 'lendToken');
    register(bundler.wstEth, 'lendToken');
  }
  for (const market of deployment.markets) {
    register(market.vault, 'lendVault');
    register(market.controller, 'lendController');
    register(market.guardianSignals, 'lendGuardianSignals');
    register(market.oracle, 'lendOracle');
    register(market.irm, 'lendIrm');
    const { rateModel } = market;
    if (rateModel.model === 'adaptive') {
      register(rateModel.implementation, 'lendAdaptiveCurveIrm');
      register(rateModel.config, 'lendAdaptiveCurveConfig');
    } else {
      register(rateModel.implementation, 'lendLinearKinkIrm');
    }
    register(market.loanToken, 'lendToken');
    register(market.collateralToken, 'lendToken');
  }
  return names;
};

/** the contracts of the chain's Lend deployment whose logs the RPC proxy serves */
export const getLendEventContractNames = (
  chainId: number,
  deploymentKey: string | undefined,
): Record<Address, LendContractName> =>
  Object.fromEntries(
    Object.entries(getLendContractNames(chainId, deploymentKey)).filter(
      ([, name]) => LEND_CONTRACTS_WITH_EVENTS.includes(name),
    ),
  );
