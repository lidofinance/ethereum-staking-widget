import { useSearchParams } from 'react-router';

import { useIsLedgerLive } from 'modules/web3';
import { getSingleQueryParam } from 'utils/get-single-query-param';
import { useConfig } from 'config/use-config';
import { useProductsUrlState } from 'config/external-config/use-products-url-state';

import {
  type EarnStateValue,
  EARN_STATES,
  computeEarnRuntimeState,
} from '../utils/earn-state-utils';

/**
 * Determines the overall earn state based on runtime context and external configuration.
 *
 * Combines runtime state (URL parameters, Ledger Live detection) with external config to determine
 * whether earn products are enabled, disabled, or partially enabled.
 *
 * State rules (opt-out):
 * - **disabled**: Earn is disabled by config, by Ledger Live, or when `?earn=disabled` is set
 * - **partial**: Only specific vaults are shown via URL allowlist (e.g., `?earn=vault1,vault2`)
 * - **enabled**: Earn is fully enabled (default for all integrations except Ledger Live)
 */
export const useEarnState = () => {
  const { products } = useConfig().externalConfig;
  const earnVaults = products.earn.vaults;

  // useIsLedgerLive adds the Wagmi connector check on top of the appFlag-based check in
  // useEarnRuntimeState. Both are needed: the flag persists across iframe rerenders,
  // while the connector check covers cases before ?app=ledger-live is set in the URL.
  const isLedgerLive = useIsLedgerLive();
  const earnRuntimeState = useEarnRuntimeState();
  const { someVaultsEnabledByURL, isVaultEnabledByUrl } = earnRuntimeState;
  const isEarnDisabledByRuntimeContext =
    earnRuntimeState.isEarnDisabledByRuntimeContext || isLedgerLive;

  const isEarnDisabledByConfig = products.earn.disabled;

  const isEarnDisabled =
    isEarnDisabledByRuntimeContext || isEarnDisabledByConfig;

  const isEarnPartial = !isEarnDisabled && someVaultsEnabledByURL;

  let earnState: EarnStateValue;
  if (isEarnPartial) {
    earnState = EARN_STATES.PARTIAL;
  } else if (isEarnDisabled) {
    earnState = EARN_STATES.DISABLED;
  } else {
    earnState = EARN_STATES.ENABLED;
  }

  const isVaultEnabled = (vaultName: string) => {
    // Respect disabled flag from external config
    // If a vault is marked as disabled in config, it cannot be re-enabled via URL
    const vaultConfig = earnVaults.find((vault) => vault.name === vaultName);
    if (!vaultConfig || vaultConfig.disabled) return false;

    // If earn is fully disabled, no vault is enabled
    if (earnState === EARN_STATES.DISABLED) return false;

    // If earn is fully enabled, all vaults are enabled
    if (earnState === EARN_STATES.ENABLED) return true;

    // In PARTIAL state: vault is enabled only if it IS in the URL allowlist
    return earnState === EARN_STATES.PARTIAL && isVaultEnabledByUrl(vaultName);
  };

  const isVaultDisabled = (vaultName: string) => !isVaultEnabled(vaultName);

  const earnVaultsEnabled = earnVaults.filter((vault) =>
    isVaultEnabled(vault.name),
  );

  return {
    ...earnRuntimeState,
    earnState,
    earnVaults,
    earnVaultsEnabled,
    isEarnEnabled: earnState === EARN_STATES.ENABLED,
    isEarnDisabled,
    isEarnPartial,
    isEarnVaultsEnabledByURL: someVaultsEnabledByURL,
    isVaultEnabled,
    isVaultDisabled,
  };
};

/**
 * Determines the earn state at runtime based on URL parameters and Ledger Live detection.
 *
 * **WARNING: It doesn't rely on external config, therefore it may not reflect the final earn state!**
 */
export const useEarnRuntimeState = () => {
  const [searchParams] = useSearchParams();
  // `earn` and `product` params, cached against iframe rerenders
  const { products } = useProductsUrlState();
  // ?app= is read directly from search params (not useAppFlag/useIsLedgerLive) because this
  // hook is called from useExternalConfigContext inside ConfigProvider, before Web3Provider
  // (Wagmi) is mounted. The full connector-based check is applied separately in useEarnState.
  const isLedgerLiveByFlag =
    getSingleQueryParam(searchParams, 'app') === 'ledger-live';

  // `?product=` without earn disables it like `?earn=disabled`
  const earnParam = products.earn.enabled
    ? products.earn.value
    : EARN_STATES.DISABLED;

  return computeEarnRuntimeState({
    isLedgerLive: isLedgerLiveByFlag,
    earnParam,
    // the SPA router has no hydration delay for query parsing
    isReady: true,
  });
};
