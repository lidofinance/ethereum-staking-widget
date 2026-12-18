import { erc20Abi, parseAbi } from 'viem';

// Only getters used to verify a deployment. The same list limits new RPC permissions.
export const LEND_ABIS = {
  lendCore: parseAbi([
    'function idToMarketParams(bytes32) view returns (address,address,address,address,uint256)',
    'function marketController(bytes32) view returns (address)',
  ]),
  lendController: parseAbi([
    'function guardianSignals() view returns (address)',
    'function marketId() view returns (bytes32)',
    'function LIDO_LEND() view returns (address)',
  ]),
  lendVault: parseAbi([
    'function asset() view returns (address)',
    'function controller() view returns (address)',
    'function marketId() view returns (bytes32)',
    'function LIDO_LEND() view returns (address)',
    'function decimals() view returns (uint8)',
  ]),
  lendAdapter: parseAbi([
    'function MORPHO() view returns (address)',
    'function WRAPPED_NATIVE() view returns (address)',
    'function WST_ETH() view returns (address)',
    'function ST_ETH() view returns (address)',
    'function BUNDLER3() view returns (address)',
  ]),
  lendVaultAdapter: parseAbi(['function BUNDLER3() view returns (address)']),
  lendToken: erc20Abi.filter(
    (item) => item.type === 'function' && item.name === 'decimals',
  ),
};

export type LendContract = keyof typeof LEND_ABIS;
