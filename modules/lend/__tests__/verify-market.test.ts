import {
  createPublicClient,
  custom,
  encodeAbiParameters,
  type Hex,
  numberToHex,
  padHex,
  parseAbiParameters,
  toFunctionSelector,
} from 'viem';
import { hoodi, mainnet } from 'viem/chains';
import { describe, expect, it, vi } from 'vitest';

import { resolveLendDeployment } from '../deployments';
import { verifyLendMarket } from '../verify-market';

const fixture = (
  chainId: number = hoodi.id,
  key = 'hoodi-testnet',
  slug = 'eth',
) => {
  const deployment = resolveLendDeployment(chainId, key);
  if (!deployment) throw new Error('Missing deployment fixture');
  const { core, markets, bundler } = deployment;
  const market = markets.find(({ id }) => id === slug);
  if (!market) throw new Error('Missing market fixture');
  const {
    marketId,
    controller,
    vault,
    guardianSignals,
    loanToken,
    collateralToken,
    oracle,
    irm,
    lltv,
  } = market;
  const paramsResult = encodeAbiParameters(
    parseAbiParameters('address,address,address,address,uint256'),
    [loanToken, collateralToken, oracle, irm, lltv],
  );
  const results: Record<string, Hex> = {
    [toFunctionSelector('idToMarketParams(bytes32)')]: paramsResult,
    [toFunctionSelector('marketController(bytes32)')]: controller,
    [toFunctionSelector('marketId()')]: marketId,
    [toFunctionSelector('guardianSignals()')]: guardianSignals,
    [toFunctionSelector('LIDO_LEND()')]: core,
    [toFunctionSelector('asset()')]: loanToken,
    [toFunctionSelector('controller()')]: controller,
    [toFunctionSelector('MORPHO()')]: core,
    [toFunctionSelector('WRAPPED_NATIVE()')]: bundler.weth,
    [toFunctionSelector('WST_ETH()')]: bundler.wstEth,
    [toFunctionSelector('ST_ETH()')]: bundler.stEth,
    [toFunctionSelector('BUNDLER3()')]: bundler.bundler3,
  };
  const code = new Set([
    core,
    vault,
    controller,
    guardianSignals,
    loanToken,
    collateralToken,
    oracle,
    irm,
    ...Object.values(bundler),
  ]);
  if (deployment.ethUsdFeed) code.add(deployment.ethUsdFeed);
  const request = vi.fn(async ({ method, params }) => {
    if (method === 'eth_chainId') return numberToHex(chainId);
    if (method === 'eth_blockNumber') return '0x123';
    expect(params[1]).toBe('0x123');
    if (method === 'eth_getCode') return code.has(params[0]) ? '0x60' : '0x';
    expect(method).toBe('eth_call');
    const { to, data } = params[0];
    expect(code.has(to)).toBe(true);
    expect(data.slice(10)).toBe(to === core ? marketId.slice(2) : '');
    if (data === toFunctionSelector('decimals()') && !results[data]) {
      return numberToHex(to === loanToken && slug !== 'eth' ? 6 : 18, {
        size: 32,
      });
    }
    const value = results[data.slice(0, 10)];
    return value === paramsResult ? value : padHex(value);
  });
  const client = createPublicClient({
    batch: { multicall: true },
    transport: custom({ request }, { retryCount: 0 }),
  });
  return { client, request, market, code, results };
};

describe('verifyLendMarket', () => {
  it.each([
    [hoodi.id, 'hoodi-pilot-2', 'eth'],
    [hoodi.id, 'hoodi-pilot-2', 'usdc-dejaaa'],
    [hoodi.id, 'hoodi-pilot-2', 'usdc-dejtrsy'],
    [hoodi.id, 'hoodi-testnet', 'eth'],
    [hoodi.id, 'hoodi-testnet', 'usdc-dejaaa'],
    [hoodi.id, 'hoodi-testnet', 'usdc-dejtrsy'],
    [mainnet.id, 'mainnet', 'eth'],
  ] as const)(
    'checks %i %s %s at one block without Multicall or writes',
    async (chainId, key, slug) => {
      const { client, market, request, code } = fixture(chainId, key, slug);
      await expect(
        verifyLendMarket(client, chainId, key, slug),
      ).resolves.toEqual({
        chainId,
        deployment: key,
        market,
        blockNumber: 0x123n,
      });
      const checked = request.mock.calls
        .filter(([call]) => call.method === 'eth_getCode')
        .map(([call]) => call.params[0]);
      expect(new Set(checked)).toEqual(code);
    },
  );

  it('rejects unknown markets and mismatched networks before reading contracts', async () => {
    const { client, request } = fixture();
    for (const key of [undefined, 'unknown', 'mainnet']) {
      await expect(
        verifyLendMarket(client, hoodi.id, key, 'eth'),
      ).rejects.toThrow('Unknown Lend market');
    }
    await expect(
      verifyLendMarket(client, hoodi.id, 'hoodi-testnet', 'unknown'),
    ).rejects.toThrow('Unknown Lend market');
    await expect(
      verifyLendMarket(client, 10, 'mainnet', 'eth'),
    ).rejects.toThrow('Unknown Lend market');
    await expect(
      verifyLendMarket(
        { ...client, chain: mainnet },
        hoodi.id,
        'hoodi-testnet',
        'eth',
      ),
    ).rejects.toThrow('network');
    expect(request).not.toHaveBeenCalled();
    await expect(
      verifyLendMarket(client, mainnet.id, 'mainnet', 'eth'),
    ).rejects.toThrow('network');
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('stops before any eth_call if bytecode is missing', async () => {
    const { client, code, market, request } = fixture();
    code.delete(market.oracle);
    await expect(
      verifyLendMarket(client, hoodi.id, 'hoodi-testnet', 'eth'),
    ).rejects.toThrow('contract code');
    expect(
      request.mock.calls.some(([call]) => call.method === 'eth_call'),
    ).toBe(false);
  });

  it.each([
    'idToMarketParams(bytes32)',
    'marketController(bytes32)',
    'guardianSignals()',
    'asset()',
    'decimals()',
    'ST_ETH()',
    'controller()',
    'marketId()',
    'LIDO_LEND()',
    'BUNDLER3()',
    'WRAPPED_NATIVE()',
    'MORPHO()',
    'WST_ETH()',
  ])(
    'rejects unexpected %s without following the returned address',
    async (signature) => {
      const { client, results, request } = fixture();
      results[toFunctionSelector(signature)] = '0xdead';
      await expect(
        verifyLendMarket(client, hoodi.id, 'hoodi-testnet', 'eth'),
      ).rejects.toThrow(signature.split('(')[0]);
      for (const [{ method, params }] of request.mock.calls) {
        if (method === 'eth_call')
          expect(params[0].to).not.toBe(padHex('0xdead', { size: 20 }));
      }
    },
  );
});
