import {
  type Abi,
  type Address,
  decodeFunctionData,
  encodeAbiParameters,
  encodeFunctionData,
  getAddress,
  isHex,
  keccak256,
} from 'viem';

import { LEND_ABIS, type LendContract } from './abi';
import { type LendMarket, resolveLendDeployment } from './deployments';
import { ST_ETH_RATE_SCALE } from './math/st-eth';

type ReadPermission = {
  address: Address;
  role: LendContract;
  allows: (data: string) => boolean;
};

const allowsRead = (
  role: LendContract,
  markets: readonly LendMarket[],
  data: string,
) => {
  if (!isHex(data, { strict: true })) return false;
  const abi = LEND_ABIS[role];
  try {
    const { functionName, args } = decodeFunctionData({ abi, data });
    // Decoding alone accepts trailing bytes and non-canonical padding.
    if (encodeFunctionData<Abi>({ abi, functionName, args }) !== data)
      return false;
    switch (functionName) {
      case 'market':
      case 'idToMarketParams':
      case 'marketController':
      case 'position':
      case 'marketIrm':
      case 'marketCurveConfig':
      case 'rateAtTarget':
      case 'marketKinkParams':
      case 'isBanned':
        return markets.some(({ marketId }) => marketId === args[0]);
      case 'borrowRateView': {
        const id = keccak256(
          encodeAbiParameters([LEND_ABIS.lendIrm[0].inputs[0]], [args[0]]),
        );
        return markets.some(({ marketId }) => marketId === id);
      }
      case 'getWstETHByStETH':
      case 'getStETHByWstETH':
        return args[0] === ST_ETH_RATE_SCALE;
      default:
        return true;
    }
  } catch {
    return false;
  }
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
    const markets = deployment.markets.filter((market) => {
      if (role === 'lendGuardian')
        return market.guardianSignals.toLowerCase() === target;
      if (role === 'lendIrm') return market.irm.toLowerCase() === target;
      if (role === 'lendAdaptive' || role === 'lendLinearKink')
        return market.rateModel.implementation.toLowerCase() === target;
      return true;
    });
    reads.set(target, {
      address: getAddress(address),
      role,
      allows: (data) => allowsRead(role, markets, data),
    });
  };

  register(deployment.core, 'lendCore');
  register(deployment.bundler.generalAdapter, 'lendAdapter');
  register(deployment.bundler.vaultAdapter, 'lendVaultAdapter');
  register(deployment.bundler.wstEth, 'lendWstEth');
  register(deployment.bundler.stEth, 'lendToken');
  for (const market of deployment.markets) {
    register(market.controller, 'lendController');
    register(market.vault, 'lendVault');
    register(market.loanToken, 'lendToken');
    register(market.collateralToken, 'lendToken');
    register(market.oracle, 'lendOracle');
    register(market.irm, 'lendIrm');
    const { rateModel } = market;
    if (rateModel.model === 'adaptive') {
      register(rateModel.implementation, 'lendAdaptive');
      register(rateModel.config, 'lendCurveConfig');
    } else {
      register(rateModel.implementation, 'lendLinearKink');
    }
    register(market.guardianSignals, 'lendGuardian');
  }
  return reads;
};
