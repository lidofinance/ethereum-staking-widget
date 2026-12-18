import Fastify from 'fastify';
import {
  type Abi,
  type Address,
  encodeFunctionData,
  type Hash,
  maxUint256,
  zeroHash,
} from 'viem';
import { hoodi, mainnet } from 'viem/chains';

import { LEND_ABIS, type LendContract } from 'modules/lend/abi';
import { resolveLendDeployment } from 'modules/lend/deployments';

const { labels } = vi.hoisted(() => ({
  labels: vi.fn(() => ({ inc: vi.fn() })),
}));
vi.mock('../../metrics/index.js', () => ({
  default: {
    request: {
      apiTimingsExternal: { startTimer: () => vi.fn() },
      ethCallToAddress: { labels },
    },
  },
}));

const upstream = vi.fn(async () => Response.json({ id: 1, result: '0x' }));
const build = async (
  chain: number,
  deployment?: string,
  rawChain = String(chain),
  overrides = '',
) => {
  vi.resetModules();
  vi.stubGlobal('fetch', upstream);
  vi.stubEnv('DEFAULT_CHAIN', rawChain);
  vi.stubEnv('DEVNET_OVERRIDES', overrides);
  vi.stubEnv('SUPPORTED_CHAINS', '1,560048');
  vi.stubEnv('LEND_DEPLOYMENT', deployment);
  for (const id of [1, 560048])
    vi.stubEnv(`EL_RPC_URLS_${id}`, 'https://rpc.test');
  const app = Fastify();
  const { rpcRoute } = await import('../rpc.js');
  await app.register(rpcRoute);
  onTestFinished(() => app.close());
  return async (payload: object, chainId = chain) =>
    (
      await app.inject({
        method: 'POST',
        url: `/api/rpc?chainId=${chainId}`,
        payload,
      })
    ).json();
};

const fixture = (chain: number, key: string) => {
  const deployment = resolveLendDeployment(chain, key);
  if (!deployment) throw new Error('Missing Lend fixture');
  return deployment;
};

const call = (params: unknown, method = 'eth_call') => ({
  id: 1,
  method,
  params,
});
const read = (marketId: Hash) =>
  encodeFunctionData({
    abi: LEND_ABIS.lendCore,
    functionName: 'idToMarketParams',
    args: [marketId],
  });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('Lend RPC permissions', () => {
  it.each([
    [hoodi.id, 'hoodi-pilot-2'],
    [hoodi.id, 'hoodi-testnet'],
    [mainnet.id, 'mainnet'],
  ] as const)(
    'scopes %i to %s without granting logs or writes',
    async (chain, key) => {
      const inject = await build(chain, key);
      const deployment = fixture(chain, key);
      const to = deployment.core.toLowerCase();
      const tx = { to, data: read(deployment.markets[0].marketId) };
      const valid = call([tx, '0xff']);
      expect(await inject(valid)).toMatchObject({ result: '0x' });
      expect(labels).toHaveBeenCalledWith(
        expect.objectContaining({
          contractName: 'lendCore',
          methodDecoded: 'idToMarketParams',
        }),
      );
      expect(upstream).toHaveBeenCalledWith(
        'https://rpc.test',
        expect.objectContaining({ body: JSON.stringify(valid) }),
      );
      upstream.mockClear();
      const denied = [
        call([{ ...tx, data: read(zeroHash) }, 'latest']),
        call([{ ...tx, data: '0xa9059cbb' }, 'latest']),
        call([{ ...tx, value: '0x1' }, 'latest']),
        call([tx, 'latest', {}]),
        call([tx, '0x-1']),
        call([tx], 'eth_estimateGas'),
        call([{ address: to }], 'eth_getLogs'),
        ...(deployment.previousAdapters?.map((address) =>
          call([{ ...tx, to: address }, 'latest']),
        ) ?? []),
      ];
      for (const bad of denied) {
        expect(await inject(bad)).toMatchObject({ error: { code: -32602 } });
      }
      expect(await inject([valid, { ...denied[0], id: 2 }])).toMatchObject([
        { id: 2, error: { code: -32602 } },
      ]);
      expect(
        await inject(valid, chain === 1 ? hoodi.id : mainnet.id),
      ).toMatchObject({ error: { code: -32602 } });
      expect(upstream).not.toHaveBeenCalled();
    },
  );

  it('only permits the registered market on a linear model', async () => {
    const deployment = fixture(hoodi.id, 'hoodi-testnet');
    const [eth, usd] = deployment.markets;
    const to = '0x1000000000000000000000000000000000000001';
    const rateModel = { model: 'linearKink', implementation: to } as const;
    vi.doMock('modules/lend/deployments', () => ({
      resolveLendDeployment: () => ({
        ...deployment,
        markets: [{ ...eth, rateModel }, usd],
      }),
    }));
    onTestFinished(() => vi.doUnmock('modules/lend/deployments'));
    const inject = await build(hoodi.id, 'hoodi-testnet');
    const query = (id: Hash) =>
      inject(
        call([
          {
            to,
            data: encodeFunctionData({
              abi: LEND_ABIS.lendLinearKink,
              functionName: 'marketKinkParams',
              args: [id],
            }),
          },
          'latest',
        ]),
      );
    expect(await query(eth.marketId)).toMatchObject({ result: '0x' });
    expect(await query(usd.marketId)).toMatchObject({
      error: { code: -32602 },
    });
    expect(upstream).toHaveBeenCalledTimes(1);
  });

  it('accepts canonical reads only for their registered market and role', async () => {
    const inject = await build(
      hoodi.id,
      'hoodi-testnet',
      String(hoodi.id),
      '560048:hoodi-devnet-1',
    );
    const { core, bundler, markets } = fixture(hoodi.id, 'hoodi-testnet');
    const [eth, usd] = markets;
    const { loanToken, collateralToken, oracle, irm, lltv, marketId } = usd;
    if (usd.rateModel.model !== 'adaptive')
      throw new Error('Missing adaptive fixture');
    const targets: Record<Exclude<LendContract, 'lendLinearKink'>, Address> = {
      lendAdaptive: usd.rateModel.implementation,
      lendCurveConfig: usd.rateModel.config,
      lendCore: core,
      lendGuardian: usd.guardianSignals,
      lendIrm: irm,
      lendController: usd.controller,
      lendOracle: oracle,
      lendToken: loanToken,
      lendVault: usd.vault,
      lendAdapter: bundler.generalAdapter,
      lendVaultAdapter: bundler.vaultAdapter,
      lendWstEth: bundler.wstEth,
    };
    const args: Record<string, readonly unknown[]> = {
      marketIrm: [marketId],
      marketCurveConfig: [marketId],
      rateAtTarget: [marketId],
      idToMarketParams: [marketId],
      marketController: [marketId],
      market: [marketId],
      position: [marketId, core],
      isBanned: [marketId, core],
      borrowRateView: [
        [loanToken, collateralToken, oracle, irm, lltv],
        [10n, 100n, 1n, 10n, 123n, 0n],
      ],
      getWstETHByStETH: [10n ** 27n],
      getStETHByWstETH: [10n ** 27n],
      convertToAssets: [maxUint256],
      balanceOf: [core],
      positionOf: [core],
      hasInstantActivation: [core],
    };
    const encode = (
      role: LendContract,
      functionName: string,
      values = args[functionName],
    ) =>
      encodeFunctionData<Abi>({
        abi: LEND_ABIS[role],
        functionName,
        args: values,
      });
    for (const role of Object.keys(targets) as (keyof typeof targets)[]) {
      const to = targets[role];
      for (const { name } of LEND_ABIS[role]) {
        const data = encode(role, name);
        expect(
          await inject(call([{ to, data }, '0x1'])),
          role + '.' + name,
        ).toMatchObject({ result: '0x' });
      }
    }
    upstream.mockClear();
    const position = encode('lendCore', 'position');
    const rate = encode('lendIrm', 'borrowRateView');
    const invalid = [
      [irm, encode('lendIrm', 'marketIrm', [zeroHash])],
      [
        usd.rateModel.implementation,
        encode('lendAdaptive', 'rateAtTarget', [zeroHash]),
      ],
      [
        usd.rateModel.implementation,
        encode('lendLinearKink', 'marketKinkParams', [marketId]),
      ],
      [usd.rateModel.config, encode('lendAdaptive', 'marketCurveConfig')],
      [eth.guardianSignals, encode('lendGuardian', 'isBanned')],
      [core, position.replace(marketId.slice(2), zeroHash.slice(2))],
      [core, position.slice(0, -2)],
      [core, position + '00'],
      [core, position.slice(0, -64) + '1' + position.slice(-63)],
      [
        irm,
        rate.replace(
          oracle.slice(2).toLowerCase(),
          eth.oracle.slice(2).toLowerCase(),
        ),
      ],
      [irm, rate.slice(0, -64) + '1' + rate.slice(-63)],
      [bundler.wstEth, encode('lendWstEth', 'getWstETHByStETH', [1n])],
      [usd.vault, position],
    ];
    for (const [to, data] of invalid) {
      expect(await inject(call([{ to, data }, 'latest']))).toMatchObject({
        error: { code: -32602 },
      });
    }
    expect(upstream).not.toHaveBeenCalled();
  });

  it.each([
    ['hoodi-testnet', ''],
    ['hoodi-testnet', 'abc'],
    ['hoodi-testnet', '560048invalid'],
    ...[
      undefined,
      '',
      'unknown',
      'constructor',
      'mainnet',
      'hoodi-pilot-2',
    ].map((key) => [key, String(hoodi.id)]),
  ])(
    'keeps testnet closed for deployment=%s DEFAULT_CHAIN=%s and preserves existing tokens',
    async (key, rawChain) => {
      const inject = await build(hoodi.id, key, rawChain);
      const { core, markets, bundler } = fixture(hoodi.id, 'hoodi-testnet');
      expect(
        await inject(
          call([{ to: core, data: read(markets[0].marketId) }, 'latest']),
        ),
      ).toMatchObject({ error: { code: -32602 } });
      expect(upstream).not.toHaveBeenCalled();
      expect(
        await inject(
          call([{ to: bundler.wstEth, data: '0x18160ddd' }, 'latest']),
        ),
      ).toMatchObject({ result: '0x' });
      expect(labels).toHaveBeenCalledWith(
        expect.objectContaining({ contractName: 'wsteth' }),
      );
    },
  );
});
