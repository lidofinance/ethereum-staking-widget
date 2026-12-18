import { getAddress, toFunctionSelector, type Address } from 'viem';

import { LEND_ABIS, type LendContract } from './abi';
import { resolveLendDeployment } from './deployments';

type ReadPermission = {
  address: Address;
  role: LendContract;
  data: Set<string>;
};

export const getLendRpcReads = (
  chainId: number,
  key: string | undefined,
  existing: readonly string[],
) => {
  const reads = new Map<string, ReadPermission>();
  const deployment = resolveLendDeployment(chainId, key);
  if (!deployment) return reads;

  // A token already used by another product keeps its ABI and permissions.
  const reserved = new Set(existing.map((address) => address.toLowerCase()));
  const register = (address: Address, role: LendContract) => {
    const target = address.toLowerCase();
    if (reserved.has(target) || reads.has(target)) return;
    const data = new Set<string>();
    for (const getter of LEND_ABIS[role]) {
      const selector = toFunctionSelector(getter);
      if (role === 'lendCore') {
        for (const { marketId } of deployment.markets) {
          data.add(selector + marketId.slice(2));
        }
      } else {
        data.add(selector);
      }
    }
    reads.set(target, { address: getAddress(address), role, data });
  };

  register(deployment.core, 'lendCore');
  register(deployment.bundler.generalAdapter, 'lendAdapter');
  register(deployment.bundler.vaultAdapter, 'lendVaultAdapter');
  for (const market of deployment.markets) {
    register(market.controller, 'lendController');
    register(market.vault, 'lendVault');
    register(market.loanToken, 'lendToken');
    register(market.collateralToken, 'lendToken');
  }
  return reads;
};
