import {
  type Abi,
  type Address,
  type Hex,
  type PublicClient,
  encodeFunctionData,
  encodeFunctionResult,
  keccak256,
  numberToHex,
} from 'viem';

import { LEND_ABIS, type LendContract } from './abi';
import { resolveLendDeployment } from './deployments';

export const verifyLendMarket = async (
  client: Pick<
    PublicClient,
    'chain' | 'getChainId' | 'getBlockNumber' | 'getCode' | 'request'
  >,
  chainId: number,
  key: string | undefined,
  slug: string,
) => {
  const deployment = resolveLendDeployment(chainId, key);
  const market = deployment?.markets.find(({ id }) => id === slug);
  if (!key || !deployment || !market) throw new Error('Unknown Lend market');
  if (
    (client.chain && client.chain.id !== chainId) ||
    (await client.getChainId()) !== chainId
  ) {
    throw new Error('Unexpected Lend network');
  }

  const { core, bundler, ethUsdFeed } = deployment;
  const { generalAdapter, vaultAdapter, bundler3, weth, stEth, wstEth } =
    bundler;
  const {
    marketId,
    loanToken,
    collateralToken,
    oracle,
    irm,
    lltv,
    controller,
    vault,
    guardianSignals,
  } = market;
  const params = encodeFunctionResult({
    abi: LEND_ABIS.lendCore,
    functionName: 'idToMarketParams',
    result: [loanToken, collateralToken, oracle, irm, lltv],
  });
  if (keccak256(params) !== marketId) throw new Error('Invalid Lend market ID');

  const blockNumber = await client.getBlockNumber({ cacheTime: 0 });
  const addresses = new Set([
    core,
    controller,
    vault,
    guardianSignals,
    loanToken,
    collateralToken,
    oracle,
    irm,
    ...Object.values(bundler),
  ]);
  if (ethUsdFeed) addresses.add(ethUsdFeed);
  await Promise.all(
    [...addresses].map(async (address) => {
      const code = await client.getCode({ address, blockNumber });
      if (!code || !/^0x(?:[a-fA-F0-9]{2})+$/.test(code)) {
        throw new Error('Missing Lend contract code');
      }
    }),
  );

  const check = async <Role extends LendContract>(
    to: Address,
    role: Role,
    functionName: (typeof LEND_ABIS)[Role][number]['name'],
    expected: Hex | number,
  ) => {
    const abi: Abi = LEND_ABIS[role];
    const args = role === 'lendCore' ? [marketId] : [];
    const data = encodeFunctionData<Abi>({ abi, functionName, args });
    // Preserve the exact allowlisted target even on clients configured for Multicall.
    const response = await client.request({
      method: 'eth_call',
      params: [{ to, data }, numberToHex(blockNumber)],
    });
    const result =
      functionName === 'idToMarketParams'
        ? expected
        : encodeFunctionResult({ abi, functionName, result: expected });
    if (response.toLowerCase() !== result) {
      throw new Error(`Unexpected ${role}.${functionName}`);
    }
  };

  await Promise.all([
    check(core, 'lendCore', 'idToMarketParams', params),
    check(core, 'lendCore', 'marketController', controller),
    check(controller, 'lendController', 'guardianSignals', guardianSignals),
    check(controller, 'lendController', 'marketId', marketId),
    check(controller, 'lendController', 'LIDO_LEND', core),
    check(vault, 'lendVault', 'asset', loanToken),
    check(vault, 'lendVault', 'controller', controller),
    check(vault, 'lendVault', 'marketId', marketId),
    check(vault, 'lendVault', 'LIDO_LEND', core),
    check(vault, 'lendVault', 'decimals', 18),
    check(loanToken, 'lendToken', 'decimals', market.loanDecimals),
    check(collateralToken, 'lendToken', 'decimals', market.collateralDecimals),
    check(generalAdapter, 'lendAdapter', 'MORPHO', core),
    check(generalAdapter, 'lendAdapter', 'WRAPPED_NATIVE', weth),
    check(generalAdapter, 'lendAdapter', 'WST_ETH', wstEth),
    check(generalAdapter, 'lendAdapter', 'ST_ETH', stEth),
    check(generalAdapter, 'lendAdapter', 'BUNDLER3', bundler3),
    check(vaultAdapter, 'lendVaultAdapter', 'BUNDLER3', bundler3),
  ]);
  return { chainId, deployment: key, market, blockNumber };
};

export type VerifiedMarket = Awaited<ReturnType<typeof verifyLendMarket>>;
